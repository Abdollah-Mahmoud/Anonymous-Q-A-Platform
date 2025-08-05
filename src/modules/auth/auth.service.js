import {
  providerEnum,
  roleEnum,
  UserModel,
} from "../../DB/models/User.model.js";
import { asyncHandler, successResponce } from "../../utils/response.js";
import * as DBService from "../../db/db.service.js";
import bcrypt from "bcryptjs";
import { generateEncryption } from "../../utils/security/encryption.security.js";

import {
  generateLoginCredentials,
  generateToken,
  getSignatures,
  signatureLevelEnum,
  verifyToken,
} from "../../utils/security/token.security.js";

import {
  compareHash,
  generateHash,
} from "../../utils/security/hash.security.js";
import { OAuth2Client } from "google-auth-library";

// signup
export const signup = asyncHandler(async (req, res, next) => {
  const { fullName, email, password, phone } = req.body;
  const checkUserExist = await UserModel.findOne({ email });
  if (await DBService.findOne({ model: UserModel, filter: { email } })) {
    return next(new Error("Email Exists", { cause: 409 }));
  }

  const hashPassword = await generateHash({ plaintext: password });
  const encPhone = await generateEncryption({ plaintext: phone });
  const [user] = await DBService.create({
    model: UserModel,
    data: [{ fullName, email, password: hashPassword, phone: encPhone }],
  });
  return successResponce({ res, status: 201, data: { user } });
});

// login
export const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  const user = await DBService.findOne({
    model: UserModel,
    filter: { email },
  });
  if (!user) {
    return next(new Error("invalid login data", { cause: 404 }));
  }

  if (!(await compareHash({ plaintext: password, hashValue: user.password }))) {
    return next(new Error("Invalid Login Data", { cause: 404 }));
  }

  const credentials = await generateLoginCredentials({ user });

  return successResponce({ res, data: { credentials } });
});

//  "payload": {
//             "iss": "https://accounts.google.com",
//             "azp": "47657469884-k6b0l729ge5k3h71v8f02gpdcdbqe4ac.apps.googleusercontent.com",
//             "aud": "47657469884-k6b0l729ge5k3h71v8f02gpdcdbqe4ac.apps.googleusercontent.com",
//             "sub": "100092960985298756732",
//             "email": "abdollah.mahmoud.am@gmail.com",
//             "email_verified": true,
//             "nbf": 1754237269,
//             "name": "Abdollah Mahmoud",
//             "given_name": "Abdollah",
//             "family_name": "Mahmoud",
//             "iat": 1754237569,
//             "exp": 1754241169,
//             "jti": "e5acc774f13547ab075bfec6f8c850107ddc5005"
//         }



// because picture didn't return in payload
// import axios from "axios";
// async function getGoogleProfile(accessToken) {
//   const { data } = await axios.get(
//     "https://www.googleapis.com/oauth2/v3/userinfo",
//     {
//       headers: {
//         Authorization: `Bearer ${accessToken}`,
//       },
//     }
//   );

//   return data; 
// }

async function VerifyGoogleAccount({ idToken } = {}) {
  const client = new OAuth2Client();

  const ticket = await client.verifyIdToken({
    idToken,
    audience: process.env.WEB_CLIENT_IDS.split(","),
  });
  const payload = ticket.getPayload();

  return payload;
}

// signup with gmail
export const signupWithGmail = asyncHandler(async (req, res, next) => {
  const { idToken } = req.body;
  const { name, email, email_verified } = await VerifyGoogleAccount({
    idToken,
  });
  if (!email_verified) {
    return next(new Error("not verified account", { cause: 400 }));
  }

  const user = await DBService.findOne({
    model: UserModel,
    filter: { email },
  });
  if (user) {
    if (user.provider === providerEnum.google) {
      return loginWithGmail(req, res, next);
    }
    return next(new Error("Email Exist", { cause: 409 }));
  }
  const [newUser] = await DBService.create({
    model: UserModel,
    data: [
      {
        fullName: name,
        email,
        confirmEmail: Date.now(),
        provider: providerEnum.google,
      },
    ],
  });
  const credentials = await generateLoginCredentials({ user: newUser });
  return successResponce({ res, status: 201, data: { credentials } });
});

// login with gmail
export const loginWithGmail = asyncHandler(async (req, res, next) => {
  const { idToken } = req.body;
  const { email, email_verified } = await VerifyGoogleAccount({
    idToken,
  });
  if (!email_verified) {
    return next(new Error("not verified account", { cause: 400 }));
  }

  const user = await DBService.findOne({
    model: UserModel,
    filter: { email, provider: providerEnum.google },
  });
  if (!user) {
    return next(
      new Error("Invalid ligin data or invalid provider", { cause: 404 })
    );
  }
  const credentials = await generateLoginCredentials({ user });

  return successResponce({ res, status: 201, data: { credentials } });
});
