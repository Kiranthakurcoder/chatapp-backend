const UserModel = require("../models/user");
const { genratetoken } = require("../utils/TokenGenrator");
const bcrypt = require("bcryptjs");
const MessageModel = require("../models/Message");

module.exports.register = async (req, res) => {
  const { email, name, passwordHash } = req.body;
  const exist = await UserModel.findOne({ email });
  if (exist) return res.json({ success: false, message: "Already registered" });
  const hash = await bcrypt.hash(passwordHash, 10);
  const user = await UserModel.create({
    name,
    email,
    passwordHash: hash,
  });

  const token = genratetoken(user);

  res.cookie("token", token, {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
  });

  res.json({ success: true, message: "Registered successfully" });
};

module.exports.login = async (req, res) => {
  const { email, passwordHash } = req.body;

  const user = await UserModel.findOne({ email });
  if (!user) return res.json({ success: false, message: "email worong" });

  const match = await bcrypt.compare(passwordHash, user.passwordHash);

  if (!match) return res.json({ success: false, message: "password worong" });

  const token = genratetoken(user);

  res.cookie("token", token, {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
  });

  res.json({ success: true, message: "Registered successfully" });
};

module.exports.logout = async (req, res) => {
  res.cookie("token", "", {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
  });

  res.json({ success: true, message: "Logged out" });
};

module.exports.deleteAccount = async (req, res) => {
  try {
    const userId = req.user.userid;

    // User ke saare messages delete
    await MessageModel.deleteMany({
      $or: [{ from: userId }, { to: userId }],
    });

    // User delete
    await UserModel.findByIdAndDelete(userId);

    // Logout
    res.clearCookie("token", {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
    });

    res.json({
      success: true,
      message: "Account deleted successfully",
    });
  } catch (err) {
    console.log(err);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};
