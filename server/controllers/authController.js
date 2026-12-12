import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { HttpError } from "../middleware/errorHandler.js";
import { signToken } from "../utils/token.js";

const BCRYPT_ROUNDS = 10;
// Compared against when the email is unknown so response time doesn't reveal it.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", BCRYPT_ROUNDS);

/** @route POST /api/auth/register */
export const register = async (req, res) => {
  const { name, email, password } = req.valid.body;

  if (await User.exists({ email })) {
    throw new HttpError(409, "Email is already registered");
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await User.create({ name, email, passwordHash });

  res.status(201).json({
    success: true,
    data: { token: signToken(user._id), user },
  });
};

/** @route POST /api/auth/login */
export const login = async (req, res) => {
  const { email, password } = req.valid.body;

  const user = await User.findOne({ email }).select("+passwordHash");
  const matches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !matches) {
    throw new HttpError(401, "Invalid email or password");
  }

  res.json({ success: true, data: { token: signToken(user._id), user } });
};

/** @route GET /api/auth/me */
export const me = async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) throw new HttpError(401, "User no longer exists");
  res.json({ success: true, data: { user } });
};
