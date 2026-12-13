const express = require('express');
const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const DOWNLOAD_DIR = path.join(__dirname, 'downloads');
if (!fs.existsSync(DOWNLOAD_DIR)) fs.mkdirSync(DOWNLOAD_DIR);

// Los archivos temporales se eliminan automáticamente después de 10 minutos
function limpiarArchivo(filePath) {
  setTimeout(() => {
    fs.unlink(filePath, () => {});
  }, 10 * 60 * 1000);
}

app.post('/convertir', (req, res) => {
  const { url } = req.body;

  if (!url || !url.startsWith('http')) {
    return res.json({ ok: false, error: 'URL inválida' });
  }

  const filename = `audio_${Date.now()}.mp3`;
  const outputPath = path.join(DOWNLOAD_DIR, filename);

  // -x: extraer audio, --audio-format mp3: convertir a mp3
  const cmd = `yt-dlp -x --audio-format mp3 -o "${outputPath}" "${url}"`;

  exec(cmd, { timeout: 120000 }, (error, stdout, stderr) => {
    if (error) {
      console.error('yt-dlp error:', stderr);
      return res.json({ ok: false, error: 'No se pudo descargar o convertir el video' });
    }

    if (!fs.existsSync(outputPath)) {
      return res.json({ ok: false, error: 'No se generó el archivo de audio' });
    }

    limpiarArchivo(outputPath);
    res.json({ ok: true, file: `/downloads/${filename}` });
  });
});

// Proporcionar descarga de archivos estáticos
app.use('/downloads', express.static(DOWNLOAD_DIR));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor ejecutándose en puerto ${PORT}`));
