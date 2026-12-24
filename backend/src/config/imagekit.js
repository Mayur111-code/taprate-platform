const ImageKit = require('imagekit');
const env = require('./env');

let client = null;

function isConfigured() {
  return Boolean(
    env.IMAGEKIT.publicKey &&
      env.IMAGEKIT.privateKey &&
      env.IMAGEKIT.urlEndpoint
  );
}

function getClient() {
  if (!isConfigured()) return null;
  if (!client) {
    client = new ImageKit({
      publicKey: env.IMAGEKIT.publicKey,
      privateKey: env.IMAGEKIT.privateKey,
      urlEndpoint: env.IMAGEKIT.urlEndpoint,
    });
  }
  return client;
}

function getAuthenticationParameters() {
  const ik = getClient();
  if (!ik) return null;
  return ik.getAuthenticationParameters();
}

async function uploadBuffer({ buffer, fileName, folder, tags = [] }) {
  const ik = getClient();
  if (!ik) {
    const err = new Error('ImageKit is not configured on the server.');
    err.code = 'IMAGEKIT_NOT_CONFIGURED';
    throw err;
  }
  const result = await ik.upload({
    file: buffer,
    fileName,
    folder,
    useUniqueFileName: true,
    tags,
  });
  return {
    fileId: result.fileId,
    url: result.url,
    thumbnailUrl: result.thumbnailUrl || result.url,
    width: result.width,
    height: result.height,
    size: result.size,
  };
}

async function deleteFile(fileId) {
  if (!fileId || String(fileId).startsWith('demo_ik_') || String(fileId).startsWith('ext_')) {
    return { deleted: false, skipped: true };
  }
  const ik = getClient();
  if (!ik) return { deleted: false, skipped: true };
  await ik.deleteFile(fileId);
  return { deleted: true };
}

module.exports = {
  isConfigured,
  getClient,
  getAuthenticationParameters,
  uploadBuffer,
  deleteFile,
};
