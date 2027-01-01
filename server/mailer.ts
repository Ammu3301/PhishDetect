export interface ResetEmailResult {
  sent: boolean;
  provider: 'resend' | 'none';
}

export async function sendPasswordResetEmail(params: {
  to: string;
  fullName: string;
  code: string;
  expiresInMinutes: number;
}): Promise<ResetEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromAddress = process.env.EMAIL_FROM?.trim() || 'PhishDetect Security <onboarding@resend.dev>';

  if (!apiKey) {
    return { sent: false, provider: 'none' };
  }

  try {
    const safeName = params.fullName.replace(/[<>]/g, '');
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [params.to],
        subject: 'Your PhishDetect password reset code',
        text: [
          `Hello ${safeName},`,
          '',
          `Your single-use PhishDetect password reset verification code is: ${params.code}`,
          '',
          `This code expires in ${params.expiresInMinutes} minutes.`,
          'If you did not request a password reset, you can safely ignore this email.',
        ].join('\n'),
        html: `
          <div style="font-family: Arial, sans-serif; background: #070B12; color: #F8FAFC; padding: 24px; border-radius: 12px;">
            <h2 style="color: #60A5FA; margin-top: 0;">PhishDetect Password Reset</h2>
            <p>Hello ${safeName},</p>
            <p>Your single-use verification code is:</p>
            <div style="font-family: monospace; font-size: 28px; font-weight: bold; letter-spacing: 6px; padding: 14px 18px; background: #0F172A; border: 1px solid #3B82F6; border-radius: 8px; display: inline-block; color: #FFFFFF;">
              ${params.code}
            </div>
            <p style="color: #94A3B8; font-size: 13px; margin-top: 18px;">
              This code expires in ${params.expiresInMinutes} minutes. If you did not request this reset, you can ignore this message.
            </p>
          </div>
        `,
      }),
    });

    if (!response.ok) {
      return { sent: false, provider: 'none' };
    }
    return { sent: true, provider: 'resend' };
  } catch {
    return { sent: false, provider: 'none' };
  }
}

export function isEmailProviderConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}
