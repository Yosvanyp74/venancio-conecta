import { registerAs } from '@nestjs/config';

export default registerAs('aws', () => ({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION || 'us-east-1',
  s3Bucket: process.env.AWS_S3_BUCKET || 'venancio-conecta-uploads',
  s3PublicUrl: process.env.AWS_S3_PUBLIC_URL,
  maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '5242880', 10),
  maxFilesPerUpload: parseInt(process.env.MAX_FILES_PER_UPLOAD || '10', 10),
}));
