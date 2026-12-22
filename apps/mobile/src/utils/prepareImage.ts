import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

const MAX_SIDE = 1600; // igual que el servidor (uploads/image-optimizer.ts)

export interface PickedImage {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
}

/**
 * Reduce una foto de la galería antes de enviarla (de varios MB a unos cientos de KB) y la devuelve
 * lista para FormData. Los PNG siguen siendo PNG para no perder la transparencia de los logos.
 */
export async function prepareImage(image: PickedImage) {
  const isPng = image.mimeType === 'image/png' || /\.png$/i.test(image.uri.split('?')[0]);
  const context = ImageManipulator.manipulate(image.uri, { maxWidth: MAX_SIDE, maxHeight: MAX_SIDE });
  const rendered = await context.renderAsync();
  try {
    const { uri } = await rendered.saveAsync({
      compress: 0.8,
      format: isPng ? SaveFormat.PNG : SaveFormat.JPEG,
    });
    const baseName = (image.fileName || 'foto').replace(/\.[^.]*$/, '');
    return {
      uri,
      name: `${baseName}.${isPng ? 'png' : 'jpg'}`,
      type: isPng ? 'image/png' : 'image/jpeg',
    };
  } finally {
    // Libera ya la memoria nativa: se pueden elegir varias fotos seguidas.
    rendered.release();
    context.release();
  }
}
