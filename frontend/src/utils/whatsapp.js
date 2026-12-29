const PHONE = '94771070544';

export function whatsappLink(message = 'Hi Salt & Fade! I have a question.') {
  return `https://wa.me/${PHONE}?text=${encodeURIComponent(message)}`;
}
