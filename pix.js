// =====================================================================
//  Pix "copia e cola" (BR Code estático, padrão EMV do Banco Central)
//  Gera o texto do Pix com chave, valor e identificador; o QR Code é
//  desenhado a partir dele. Nada sai do navegador: não há servidor.
// =====================================================================

// campo EMV: id (2 dígitos) + tamanho (2 dígitos) + valor
const campo = (id, valor) => id + String(valor.length).padStart(2, '0') + valor;

// os campos de nome e cidade aceitam só letras sem acento
const limpa = (t, max) => t.normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^A-Za-z0-9 ]/g, '').trim().toUpperCase().slice(0, max);

// CRC16-CCITT (polinômio 0x1021, início 0xFFFF), exigido no campo 63
function crc16(texto) {
  let crc = 0xFFFF;
  for (let i = 0; i < texto.length; i++) {
    crc ^= texto.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

// "R$ 24,90" -> "24.90"; aceita número também
export function valorPix(preco) {
  if (typeof preco === 'number') return preco.toFixed(2);
  const n = parseFloat(String(preco).replace(/[^\d,.]/g, '').replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n.toFixed(2) : '';
}

export function brcode({ chave, nome, cidade, valor = '', txid = '***' }) {
  const conta = campo('00', 'br.gov.bcb.pix') + campo('01', chave.trim());
  const id = (txid || '***').replace(/[^A-Za-z0-9*]/g, '').slice(0, 25) || '***';
  const corpo =
    campo('00', '01') +
    campo('26', conta) +
    campo('52', '0000') +
    campo('53', '986') +
    (valor ? campo('54', valor) : '') +
    campo('58', 'BR') +
    campo('59', limpa(nome, 25) || 'RECEBEDOR') +
    campo('60', limpa(cidade, 15) || 'BRASIL') +
    campo('62', campo('05', id)) +
    '6304';
  return corpo + crc16(corpo);
}

export const _teste = { crc16 };
