# Retrato do fio em 3D (Blender)

Gera `public/video/fio-3d.{mp4,webm,webp}`, o vídeo do card "Retrato do seu fio".

1. Instale o Blender como módulo Python (`pip install bpy`, Python 3.13).
2. `python anima.py quadros 24` renderiza 120 quadros (5 s a 24 por segundo), fundo transparente.
3. Ponha cada quadro sobre o creme do card (#FBF7F0) e junte com o ffmpeg:
   `ffmpeg -framerate 24 -i comp/q%03d.png -c:v libx264 -crf 24 -pix_fmt yuv420p -movflags +faststart fio-3d.mp4`

O app toca o vídeo até o ponto dos registros da cliente e para ali (ver `PainelFio.tsx`).
