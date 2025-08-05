import { asyncHandler, successResponce } from "../../utils/response.js";
import { decryptEncryption } from "../../utils/security/encryption.security.js";
import { generateLoginCredentials } from "../../utils/security/token.security.js";

export const profile = asyncHandler(async (req, res, next) => {
  req.user.phone = await decryptEncryption({ cypherText: req.user.phone });
  return successResponce({ res, data: { user: req.user } });
});

export const getNewLoginCredentials = asyncHandler(async (req, res, next) => {
  const credentials = await generateLoginCredentials({ user: req.user });

  return successResponce({ res, data: { credentials } });
});
