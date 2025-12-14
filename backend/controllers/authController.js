import Speakeasy from "speakeasy";
import QRCode from "qrcode";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

// Generate token
export const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: "7d" });  
};

// register
export const register = async (req, res) => {
  try {
    const { email, password } = req.body;

    // check if user exist
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: "User already exsit" });
    }

    // creat new user
    const user = await User.create({ email, password });

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      userId: user._id
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};


//  login step 1: verify credentials
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // check password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res. status(401).json({ message: 'Invalid credentials' });
    }

    // if 2FA is not enable, login directly
    if (!user.twoFactorEnabled) {
      const token = generateToken(user._id);
      res.json({
        message: "login successfull",
        token,
        towFactorEnabled: false
      })
    }

    // if 2FA is enabled, required token verification
    res.json({
      message: "Please provide 2FA token",
      towFactorEnabled: true,
      userId: user.id
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Login step 2: Verify 2FA token
export const verify2FAToken = async (req, res) => {
  try {
    const { userId, token } = req.body;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    //  verify token
    const isVerified = Speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: "base32",
      token: token, // OTP
      window: 2
    });

    if (!isVerified) {
      return res. status(401).json({ message: 'Invalid 2FA token' });
    }

    // genrate jwt
    const jwtToken = generateToken(user._id);

    res.json({
      message: "Login successfull",
      jwtToken: jwtToken
    });

  } catch (error) {
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// setup 2FA: generate secret and QR code;
export const setup2FA = async (req, res) => {
  try {
    const userId = req.user.id; // from auth middleware

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // genertae secret
    const secret = Speakeasy.generateSecret({
      name: `My App (${user.email})`
    });

    // save secret temporarily (not enabled yet)
    user.twoFactorSecret = secret.base32;
    await user.save();

    // geneate QR code
    // const qrCode = await QRCode.toDataURL(secret.otpauth_url);
    const qrCodeUrl = await new Promise((resolve, reject) => {
      QRCode.toDataURL(secret.otpauth_url, (err, url) => {
        if (err) reject(err);
        else  resolve(url);
      })
    })

    res.json({
      message: "Scan this QR code with your authenticator app",
      qrCode: qrCodeUrl,
      secret: secret.base32
    });

  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error. message });
  }
};

// Enable 2FA verify toke and enable
export const enable2FA = async (req, res) => {
  try {
    const userId = req.user.id;
    const { token } = req.body;

    const user = await User.findById(userId);
    if (!user || !user.twoFactorSecret) {
      return res.status(400).json({ message: 'Setup 2FA first' });
    }

    // verify token (OTP)
    const isVerified = Speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: "base32",
      token: token,
      window: 2
    });

    if (!isVerified) {
      return res.status(401).json({ message: 'Invalid token' });
    }

    //  enable 2FA
    user.twoFactorEnabled = true;
    res.json({ message: '2FA enabled successfully' });
    await user.save();
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Disable 2FA token
export const disable2FA = async (req, res) => {
  try {
    const token = req.body;
    const userId = req.user.id;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // verify token before disabling
    const verified = Speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: "base32",
      token: token,
      window: 2
    });

    if (!verified) {
      return res. status(401).json({ message: 'Invalid token' });
    }

    //  disable 2FA
    user.twoFactorEnabled = false;
    user.twoFactorSecret = null;
    await user.save();

    res.json({ message: '2FA disabled successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}