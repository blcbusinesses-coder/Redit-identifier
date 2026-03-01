import { supabase } from '@/lib/supabase';
import OpenAI from 'openai';
import { sendDigest } from '@/lib/sendDigest';

// ---------------------------------------------------------------------------
// Clients
// ---------------------------------------------------------------------------
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const SERPER_API_KEY = process.env.SERPER_API_KEY;
const SERPER_URL = 'https://google.serper.dev/search';

// ---------------------------------------------------------------------------
// Helper: generate 6 Reddit search queries for a product group
// ---------------------------------------------------------------------------
async function generateQueries(group) {
    const completion = await openai.chat.completions.create({
        model: 'gpt-4o',
        temperature: 0.7,
        response_format: { type: 'json_object' },
        messages: [
            {
                role: 'system',
                content:
                    'You are a Reddit marketing researcher. Return ONLY valid JSON in the shape: { "queries": ["...", ...] }',
            },
            {
                role: 'user',
                content: `Product: ${group.name}\nDescription: ${group.description ?? ''}\n\n` +
                    'Generate exactly 6 short search queries that real Reddit users would type when experiencing a problem ' +
                    'that this product solves. Return them as a JSON array of plain strings inside a "queries" key. ' +
                    'Do NOT include "site:reddit.com" — just the raw user query.',
            },
        ],
    });

    const parsed = JSON.parse(completion.choices[0].message.content);
    const queries = parsed.queries ?? [];
    if (!Array.isArray(queries) || queries.length === 0) {
        throw new Error('OpenAI returned no queries');
    }
    return queries.slice(0, 6);
}

// ---------------------------------------------------------------------------
// Helper: search Reddit via Serper for a single query
// ---------------------------------------------------------------------------
async function searchReddit(query) {
    const response = await fetch(SERPER_URL, {
        method: 'POST',
        headers: {
            'X-API-KEY': SERPER_API_KEY,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            q: `site:reddit.com ${query}`,
            num: 5,
        }),
    });

    if (!response.ok) {
        throw new Error(`Serper error ${response.status}: ${await response.text()}`);
    }

    const data = await response.json();
    const organic = data.organic ?? [];

    return organic.slice(0, 5).map((r) => ({
        url: r.link ?? '',
        title: r.title ?? '',
        snippet: r.snippet ?? '',
        subreddit: extractSubreddit(r.link ?? ''),
    }));
}

function extractSubreddit(url) {
    const match = url.match(/reddit\.com\/r\/([^/]+)/);
    return match ? match[1] : '';
}

// ---------------------------------------------------------------------------
// Helper: score relevance for a batch of posts
// ---------------------------------------------------------------------------
async function scoreRelevance(group, posts) {
    const completion = await openai.chat.completions.create({
        model: 'gpt-4o',
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [
            {
                role: 'system',
                content:
                    'You are a relevance scoring assistant. Return ONLY valid JSON in the shape: { "scores": [{ "index": 0, "score": 7 }, ...] }',
            },
            {
                role: 'user',
                content:
                    `Product: ${group.name}\nDescription: ${group.description ?? ''}\n\n` +
                    'Score each Reddit post 0-10 based on how likely the poster would benefit from this product. ' +
                    '10 = perfect fit, 0 = completely unrelated. Return a "scores" array with "index" and "score" per post.\n\n' +
                    'Posts:\n' +
                    posts
                        .map(
                            (p, i) =>
                                `[${i}] Title: ${p.title}\nSnippet: ${p.snippet}`
                        )
                        .join('\n\n'),
            },
        ],
    });

    const parsed = JSON.parse(completion.choices[0].message.content);
    const scoreMap = {};
    for (const entry of parsed.scores ?? []) {
        scoreMap[entry.index] = entry.score ?? 0;
    }
    return scoreMap;
}

// ---------------------------------------------------------------------------
// Helper: draft a Reddit reply for a single post
// ---------------------------------------------------------------------------
async function draftReply(group, post) {
    const completion = await openai.chat.completions.create({
        model: 'gpt-4o',
        temperature: 0.8,
        messages: [
            {
                role: 'system',
                content:
                    'Write a short, genuine Reddit reply — aim for 3-5 sentences total. ' +
                    'Use natural flowing paragraphs, no bullet points or lists. ' +
                    'Spend most of the reply giving real, direct advice that actually helps. ' +
                    'Then in one casual sentence at the very end, mention ' +
                    group.name +
                    ' as something worth checking out. Sound like a knowledgeable friend, never a marketer.',
            },
            {
                role: 'user',
                content:
                    `Reddit post title: ${post.title}\n` +
                    `Context snippet: ${post.snippet}\n\n` +
                    `Product being referenced: ${group.name} — ${group.description ?? ''}`,
            },
        ],
    });
    return completion.choices[0].message.content.trim();
}

// ---------------------------------------------------------------------------
// Main: process one product group end-to-end
// ---------------------------------------------------------------------------
async function processGroup(group) {
    const log = {
        group_id: group.id,
        queries_generated: 0,
        hits_found: 0,
        email_sent: false,
    };

    // Step 1 – Generate queries
    const queries = await generateQueries(group);
    log.queries_generated = queries.length;

    // Step 2 – Search Reddit via Serper for each query
    const allResults = [];
    for (const query of queries) {
        try {
            const results = await searchReddit(query);
            allResults.push(...results);
        } catch (err) {
            console.error(`[scan] Serper error for query "${query}":`, err.message);
        }
    }

    // Step 3 – Deduplicate by URL
    const seen = new Set();
    const unique = allResults.filter((r) => {
        if (!r.url || seen.has(r.url)) return false;
        seen.add(r.url);
        return true;
    });

    if (unique.length === 0) {
        await saveLog(log);
        return { group: group.name, queries: log.queries_generated, hits: 0 };
    }

    // Step 4 – Score relevance in one batch call
    const scoreMap = await scoreRelevance(group, unique);
    const relevant = unique.filter((_, i) => (scoreMap[i] ?? 0) >= 6);

    log.hits_found = relevant.length;

    // Step 5 – Draft replies & save results
    const savedResults = [];
    for (const post of relevant) {
        try {
            const draftedReply = await draftReply(group, post);

            const { data: inserted, error } = await supabase
                .from('scan_results')
                .insert([{
                    group_id: group.id,
                    post_url: post.url,
                    post_title: post.title,
                    subreddit: post.subreddit,
                    drafted_reply: draftedReply,
                }])
                .select()
                .single();

            if (error) {
                console.error(`[scan] Supabase insert error for ${post.url}:`, error.message);
            } else {
                savedResults.push(inserted);
            }
        } catch (err) {
            console.error(`[scan] Reply draft error for ${post.url}:`, err.message);
        }
    }

    // Step 6 – Save scan log
    const logId = await saveLog(log);

    // Step 7 – Send email digest (skip if no results)
    if (savedResults.length > 0) {
        try {
            await sendDigest(group, savedResults, logId);
        } catch (err) {
            console.error(`[scan] sendDigest error for group "${group.name}":`, err.message);
        }
    }

    return {
        group: group.name,
        queries: log.queries_generated,
        hits: log.hits_found,
        emailSent: savedResults.length > 0,
    };
}

/** Inserts a scan_log row and returns its id (or null on error). */
async function saveLog(log) {
    const { data, error } = await supabase
        .from('scan_logs')
        .insert([log])
        .select('id')
        .single();
    if (error) {
        console.error('[scan] Failed to save log:', error.message);
        return null;
    }
    return data.id;
}

// ---------------------------------------------------------------------------
// Route handler
// ---------------------------------------------------------------------------
export async function POST(request) {
    try {
        // Optional: scope scan to a single group_id
        let groupId = null;
        try {
            const body = await request.json();
            groupId = body?.group_id ?? null;
        } catch {
            // No body or invalid JSON — scan all groups
        }

        let query = supabase
            .from('product_groups')
            .select('*')
            .eq('active', true);

        if (groupId) {
            query = query.eq('id', groupId);
        }

        const { data: groups, error: groupsError } = await query;

        if (groupsError) {
            return Response.json({ error: groupsError.message }, { status: 500 });
        }

        if (!groups || groups.length === 0) {
            return Response.json({ message: 'No active product groups found.' });
        }

        // Process each group independently — one failure never stops the others
        const results = await Promise.allSettled(groups.map((g) => processGroup(g)));

        const summary = results.map((r, i) => {
            if (r.status === 'fulfilled') return r.value;
            return {
                group: groups[i].name,
                error: r.reason?.message ?? 'Unknown error',
            };
        });

        return Response.json({ success: true, summary });
    } catch (err) {
        console.error('[scan] Fatal error:', err);
        return Response.json({ error: err.message }, { status: 500 });
    }
}
