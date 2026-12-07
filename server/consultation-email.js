export function getConsultationEmail({ RESEND_API_KEY, CONSULTATION_EMAIL_FROM, CONSULTATION_EMAIL_TO }) {
  if (!RESEND_API_KEY || !CONSULTATION_EMAIL_FROM || !CONSULTATION_EMAIL_TO) return undefined;

  return async (record) => {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `hai-tailor-consultation/${record.id}`,
      },
      body: JSON.stringify({
        from: CONSULTATION_EMAIL_FROM,
        to: [CONSULTATION_EMAIL_TO],
        subject: 'HAI Tailor có yêu cầu tư vấn mới',
        text: [
          `Họ và tên: ${record.customer}`,
          `Số điện thoại: ${record.phone}`,
          `Dịch vụ: ${record.service}`,
          `Mẫu quan tâm: ${record.product || 'Chưa chọn'}`,
          `Nội dung tư vấn: ${record.notes || 'Không có'}`,
          '',
          'Xem yêu cầu trong trang quản trị: https://haitailor.com/admin#yeu-cau-tu-van',
        ].join('\n'),
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error('Consultation email was not accepted.');
  };
}
