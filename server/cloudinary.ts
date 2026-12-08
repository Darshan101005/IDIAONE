import { v2 as cloudinary } from 'cloudinary';

const configured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET,
);

if (configured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export const isCloudinaryReady = () => configured;

export async function uploadImageBuffer(
  buffer: Buffer,
  subfolder: 'avatars' | 'nominations',
  publicIdPrefix: string,
): Promise<{ url: string; publicId: string }> {
  if (!configured) {
    throw new Error('Cloudinary is not configured on the server.');
  }
  const folder = `IDIAONE/${subfolder}`;
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: `${publicIdPrefix}-${Date.now()}`,
        resource_type: 'image',
        overwrite: true,
        transformation:
          subfolder === 'avatars'
            ? [
                {
                  width: 480,
                  height: 480,
                  crop: 'fill',
                  gravity: 'face',
                  quality: 'auto',
                  fetch_format: 'auto',
                },
              ]
            : [{ width: 1200, height: 1200, crop: 'limit', quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error || !result) return reject(error ?? new Error('Upload failed.'));
        resolve({ url: result.secure_url, publicId: result.public_id });
      },
    );
    stream.end(buffer);
  });
}

export async function deleteCloudinaryAsset(publicId: string) {
  if (!configured || !publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  } catch {
    // Non-fatal cleanup
  }
}

export { cloudinary };
