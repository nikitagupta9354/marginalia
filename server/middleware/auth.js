import { ApiError, asyncHandler } from '../utils/http.js';
import { userFromRequest } from '../utils/token.js';

export const protect = asyncHandler(async (req, res, next) => {
  const user = await userFromRequest(req);
  if (!user) throw new ApiError(401, 'UNAUTHORIZED');
  req.user = user;
  next();
});
