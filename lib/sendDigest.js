import { Resend } from 'resend';
import { supabase } from '@/lib/supabase';

const resend = new Resend(process.env.RESEND_API_KEY);

// ---------------------------------------------------------------------------
// Build the HTML email body
// ---------------------------------------------------------------------------
function buildEmailHtml(group, results, date) {
    const resultRows = results
        .map(
            (r, i) => `
    <tr>
      <td style="padding: 0 0 32px 0;">
        <!-- Header row: subreddit + index -->
        <table width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr>
            <td>
              <span style="
                display: inline-block;
                background: #ff4500;
                color: #ffffff;
                font-size: 11px;
                font-weight: 700;
                letter-spacing: 0.5px;
                text-transform: uppercase;
                padding: 3px 9px;
                border-radius: 20px;
                margin-bottom: 6px;
              ">r/${r.subreddit || 'reddit'}</span>
            </td>
            <td align="right">
              <span style="color: #9ca3af; font-size: 12px;">#${i + 1}</span>
            </td>
          </tr>
        </table>

        <!-- Post title -->
        <h3 style="
          margin: 4px 0 8px;
          font-size: 16px;
          font-weight: 600;
          color: #111827;
          line-height: 1.4;
        ">${escapeHtml(r.post_title || 'Untitled post')}</h3>

        <!-- Clickable Reddit link -->
        <a href="${r.post_url}" style="
          display: inline-block;
          font-size: 12px;
          color: #6366f1;
          margin-bottom: 14px;
          text-decoration: none;
          word-break: break-all;
        " target="_blank">🔗 View on Reddit →</a>

        <!-- Drafted reply box -->
        <div style="
          background: #f8fafc;
          border-left: 4px solid #6366f1;
          border-radius: 0 8px 8px 0;
          padding: 16px 18px;
        ">
          <p style="
            margin: 0 0 6px;
            font-size: 11px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.6px;
            color: #6366f1;
          ">Drafted Reply</p>
          <p style="
            margin: 0;
            font-size: 14px;
            color: #374151;
            line-height: 1.7;
            white-space: pre-wrap;
          ">${escapeHtml(r.drafted_reply || '')}</p>
        </div>
      </td>
    </tr>

    <!-- Divider between results -->
    ${i < results.length - 1
                    ? '<tr><td style="padding-bottom: 32px; border-bottom: 1px solid #e5e7eb;"></td></tr>'
                    : ''
                }
  `
        )
        .join('');

    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(group.name)} — Reddit Digest</title>
</head>
<body style="margin: 0; padding: 0; background: #f3f4f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">

  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background: #f3f4f6; padding: 40px 16px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" border="0" style="max-width: 600px; width: 100%;">

          <!-- Header -->
          <tr>
            <td style="
              background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
              border-radius: 12px 12px 0 0;
              padding: 32px 36px;
            ">
              <h1 style="margin: 0 0 4px; font-size: 22px; font-weight: 700; color: #ffffff;">
                ${escapeHtml(group.name)}
              </h1>
              <p style="margin: 0; font-size: 14px; color: rgba(255,255,255,0.75);">
                Reddit Lead Digest &nbsp;·&nbsp; ${date}
              </p>
            </td>
          </tr>

          <!-- Stats bar -->
          <tr>
            <td style="
              background: #4f46e5;
              padding: 12px 36px;
            ">
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="color: rgba(255,255,255,0.9); font-size: 13px;">
                    🎯 &nbsp;<strong>${results.length}</strong> high-relevance post${results.length !== 1 ? 's' : ''} found
                  </td>
                  <td align="right" style="color: rgba(255,255,255,0.65); font-size: 12px;">
                    Scored ≥ 6/10 by GPT-4o
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="
              background: #ffffff;
              padding: 36px;
              border-radius: 0 0 12px 12px;
            ">
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                ${resultRows}
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 20px 0; text-align: center;">
              <p style="margin: 0; font-size: 11px; color: #9ca3af;">
                Sent by Reddit Lead Tool &nbsp;·&nbsp; ${date}
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>

</body>
</html>`;
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------
/**
 * sendDigest
 * @param {object} group      — product_groups row
 * @param {object[]} results  — scan_results rows for this group
 * @param {string} logId      — scan_logs.id to mark email_sent = true on success
 */
export async function sendDigest(group, results, logId) {
    if (!results || results.length === 0) return;

    const date = new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });

    const subject = `[${group.name}] — Reddit Digest, ${date} | ${results.length} Hit${results.length !== 1 ? 's' : ''} Found`;
    const html = buildEmailHtml(group, results, date);

    const { error: sendError } = await resend.emails.send({
        from: 'Reddit Lead Tool <digest@resend.dev>',
        to: group.email,
        subject,
        html,
    });

    if (sendError) {
        console.error(`[sendDigest] Resend error for group "${group.name}":`, sendError);
        return;
    }

    console.log(`[sendDigest] Email sent to ${group.email} for group "${group.name}"`);

    // Mark email_sent = true on the scan_log
    if (logId) {
        const { error: updateError } = await supabase
            .from('scan_logs')
            .update({ email_sent: true })
            .eq('id', logId);

        if (updateError) {
            console.error('[sendDigest] Failed to update scan_log email_sent:', updateError.message);
        }
    }
}
