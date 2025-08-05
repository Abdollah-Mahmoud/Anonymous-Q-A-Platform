import jwt from "jsonwebtoken";
import { roleEnum, UserModel } from "../../DB/models/User.model.js";
import * as DBService from "../../db/db.service.js";
export const signatureLevelEnum = { bearer: "Bearer", system: "System" };
export const tokenTypeEnum = { access: "access", refresh: "refresh" };

export const generateToken = async ({
  payload = {},
  secret = process.env.ACCESS_USER_TOKEN_SIGNATURE,
  options = {
    expiresIn: Number(process.env.ACCESS_TOKEN_EXPIRES_IN),
  },
} = {}) => {
  return jwt.sign(payload, secret, options);
};

export const verifyToken = async ({
  token = "",
  secret = process.env.ACCESS_USER_TOKEN_SIGNATURE,
} = {}) => {
  if (!token) {
    throw new Error("Authorization token is missing");
  }
  return jwt.verify(token, secret);
};

export const getSignatures = async ({ signatureLevel = "Bearer" } = {}) => {
  let signatures = { accessSignature: undefined, refreshSignature: undefined };
  switch (signatureLevel) {
    case signatureLevelEnum.system:
      signatures.accessSignature = process.env.ACCESS_SYSTEM_TOKEN_SIGNATURE;
      signatures.refreshSignature = process.env.REFRESH_SYSTEM_TOKEN_SIGNATURE;
      break;

    default:
      signatures.accessSignature = process.env.ACCESS_USER_TOKEN_SIGNATURE;
      signatures.refreshSignature = process.env.REFRESH_USER_TOKEN_SIGNATURE;
      break;
  }
  return signatures;
};

export const decodedToken = async ({
  next,
  authorization = "",
  tokenType = tokenTypeEnum.access,
}) => {
  if (
    !authorization ||
    typeof authorization !== "string" ||
    !authorization.includes(" ")
  ) {
    return next(
      new Error("Authorization header is missing or malformed", { cause: 401 })
    );
  }

  const [bearer, token] = authorization.split(" ");
  if (!bearer || !token) {
    return next(new Error("Missing token parts", { cause: 401 }));
  }

  let signatures = await getSignatures({ signatureLevel: bearer });

  const decoded = await verifyToken({
    token,
    secret:
      tokenType === tokenTypeEnum.access
        ? signatures.accessSignature
        : signatures.refreshSignature,
  });
  console.log(decoded);

  const user = await DBService.findById({
    model: UserModel,
    id: decoded._id,
  });
  if (!user) {
    return next(new Error("account not registered", { cause: 404 }));
  }

  return user;
};

export const generateLoginCredentials = async ({user} = {}) => {
  let signatures = await getSignatures({
    signatureLevel:
      user.role != roleEnum.user
        ? signatureLevelEnum.system
        : signatureLevelEnum.bearer,
  });

  const access_token = await generateToken({
    payload: { _id: user._id },
    secret: signatures.accessSignature,
  });

  const refresh_token = await generateToken({
    payload: { _id: user._id },
    secret: signatures.refreshSignature,
    options: {
      expiresIn: Number(process.env.REFRESH_TOKEN_EXPIRES_IN),
    },
  });
  return { access_token, refresh_token };
};
