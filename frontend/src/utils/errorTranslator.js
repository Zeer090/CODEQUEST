/**
 * Menerjemahkan pesan error raw JavaScript menjadi bahasa edukatif
 * yang ramah dan mudah dipahami siswa pemula (SMP-SMA).
 */
export function translateErrorMessage(rawError = '') {
  if (!rawError) return 'Terjadi kesalahan eksekusi kode.';

  const err = String(rawError);

  if (err.includes('is not defined')) {
    const match = err.match(/([a-zA-Z0-9_$]+) is not defined/);
    const varName = match ? match[1] : 'variabel';
    return `🔍 Variabel "${varName}" belum dibuat atau salah ketik! Pastikan kamu sudah mendeklarasikannya menggunakan 'const' atau 'let'.`;
  }

  if (err.includes('Unexpected token')) {
    return '⚠️ Ada tanda baca yang hilang atau berlebih (periksa tanda kurung (), kurung kurawal {}, atau tanda kutip "").';
  }

  if (err.includes('is not a function')) {
    const match = err.match(/([a-zA-Z0-9_$]+) is not a function/);
    const fnName = match ? match[1] : 'nama fungsi';
    return `⚙️ "${fnName}" bukan merupakan fungsi yang valid. Periksa kembali penulisan nama fungsi atau pemanggilannya.`;
  }

  if (err.includes('Assignment to constant variable')) {
    return '🔒 Kamu mencoba mengubah nilai variabel "const". Variabel const bersifat tetap. Gunakan "let" jika nilainya perlu diubah.';
  }

  if (err.includes('Unexpected end of input')) {
    return '📝 Ada penutup kurung kurawal } atau tanda kurung ) yang belum ditutup di akhir kodemu.';
  }

  return `Pesan Eror Sistem: ${err}`;
}
