import { generateId, hashPassword, isValidEmail, isValidMobile } from '../utils/crypto.js';

const SESSION_DURATION_MS = 1000 * 60 * 60 * 24; // 24 hours

export function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash: _ignored, ...safe } = user;
  return safe;
}

export function isSessionValid(session, now = Date.now()) {
  if (!session || !session.userId || !session.expiresAt) return false;
  return Number(session.expiresAt) > now;
}

export function getActiveUser(state, now = Date.now()) {
  if (!isSessionValid(state.session, now)) return null;
  const found = state.users.find((u) => u.id === state.session.userId);
  return sanitizeUser(found);
}

/**
 * SRS 3.2.2 User Registration
 */
export async function registerCustomer(state, payload) {
  const name = String(payload?.name ?? '').trim();
  const email = String(payload?.email ?? '').trim().toLowerCase();
  const mobile = String(payload?.mobile ?? '').trim();
  const password = String(payload?.password ?? '');
  const confirmPassword = String(payload?.confirmPassword ?? '');

  if (name.length < 2) {
    return { ok: false, error: 'Full name must be at least 2 characters.' };
  }
  if (!email && !mobile) {
    return { ok: false, error: 'Please provide a valid email address or mobile number.' };
  }
  if (email && !isValidEmail(email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (mobile && !isValidMobile(mobile)) {
    return { ok: false, error: 'Mobile number must be a valid 10-digit Indian mobile number.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters long.' };
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    return { ok: false, error: 'Passwords do not match.' };
  }

  const duplicate = state.users.find(
    (u) => (email && u.email.toLowerCase() === email) || (mobile && u.mobile === mobile)
  );
  if (duplicate) {
    return { ok: false, error: 'An account with this email or mobile number is already registered.' };
  }

  const passwordHash = await hashPassword(password);
  const userId = generateId('user');
  const newUser = {
    id: userId,
    name,
    email,
    mobile,
    passwordHash,
    role: 'customer',
    address: {
      street: '',
      city: '',
      state: '',
      pinCode: '',
      landmark: '',
    },
    createdAt: new Date().toISOString(),
  };

  const guestCart = state.carts?.guest ?? [];
  const nextState = {
    ...state,
    users: [...state.users, newUser],
    carts: {
      ...state.carts,
      [userId]: [...guestCart],
      guest: [],
    },
    session: {
      userId,
      role: newUser.role,
      expiresAt: Date.now() + SESSION_DURATION_MS,
    },
  };

  return { ok: true, state: nextState, user: sanitizeUser(newUser) };
}

/**
 * SRS 3.2.3 User Authentication (Customer and Admin)
 */
export async function authenticateUser(state, { identifier, password, requiredRole = null }) {
  const idClean = String(identifier ?? '').trim().toLowerCase();
  const passClean = String(password ?? '');

  if (!idClean || !passClean) {
    return { ok: false, error: 'Please enter both login identifier and password.' };
  }

  const user = state.users.find(
    (u) => u.email.toLowerCase() === idClean || u.mobile === idClean
  );

  if (!user) {
    return { ok: false, error: 'Invalid credentials. Please check your email/mobile and password.' };
  }

  const enteredHash = await hashPassword(passClean);
  if (enteredHash !== user.passwordHash) {
    return { ok: false, error: 'Invalid credentials. Please check your email/mobile and password.' };
  }

  if (requiredRole && user.role !== requiredRole) {
    return { ok: false, error: `Access denied. ${requiredRole} privileges are required.` };
  }

  // Merge guest cart into user cart on customer login
  const guestCart = state.carts?.guest ?? [];
  const existingUserCart = state.carts?.[user.id] ?? [];
  let mergedCart = [...existingUserCart];
  if (user.role === 'customer' && guestCart.length > 0) {
    for (const gItem of guestCart) {
      const idx = mergedCart.findIndex((item) => item.productId === gItem.productId);
      if (idx >= 0) {
        mergedCart[idx] = { ...mergedCart[idx], quantity: mergedCart[idx].quantity + gItem.quantity };
      } else {
        mergedCart.push({ ...gItem });
      }
    }
  }

  const nextState = {
    ...state,
    carts: {
      ...state.carts,
      [user.id]: mergedCart,
      guest: user.role === 'customer' ? [] : guestCart,
    },
    session: {
      userId: user.id,
      role: user.role,
      expiresAt: Date.now() + SESSION_DURATION_MS,
    },
  };

  return { ok: true, state: nextState, user: sanitizeUser(user) };
}

/**
 * SRS 3.2.13 Logout
 */
export function logoutUser(state) {
  return {
    ok: true,
    state: {
      ...state,
      session: null,
    },
  };
}

export function updateUserProfile(state, userId, updates) {
  const idx = state.users.findIndex((u) => u.id === userId);
  if (idx < 0) return { ok: false, error: 'User account not found.' };

  const name = String(updates?.name ?? state.users[idx].name).trim();
  if (name.length < 2) {
    return { ok: false, error: 'Name must be at least 2 characters.' };
  }

  const updatedUser = {
    ...state.users[idx],
    name,
    address: {
      ...state.users[idx].address,
      ...(updates.address ?? {}),
    },
  };

  const nextUsers = [...state.users];
  nextUsers[idx] = updatedUser;

  return {
    ok: true,
    state: { ...state, users: nextUsers },
    user: sanitizeUser(updatedUser),
  };
}
