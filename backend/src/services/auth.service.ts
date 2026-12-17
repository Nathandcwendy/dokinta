/**
 * Authentication business logic: registration, credential verification, JWT issuance, and self-profile updates.
 */
import { ConflictError, ForbiddenError, NotFoundError, UnauthorizedError } from '../errors/AppError.js';
import { providerProfileRepository } from '../repositories/providerProfile.repository.js';
import { type PublicUserDto, toPublicUser, userRepository } from '../repositories/user.repository.js';
import { signAccessToken } from '../utils/jwt.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { type LoginInput, type RegisterInput, type UpdateMeInput } from '../validators/auth.validator.js';

export interface AuthResponse {
  user: PublicUserDto;
  token: string;
}

export const authService = {
  /**
   * Registers a new `patient` or `doctor` account and returns a signed Bearer JWT.
   * @throws {ConflictError} When the email is already registered.
   */
  async register(input: RegisterInput): Promise<AuthResponse> {
    const existing = await userRepository.findByEmail(input.email);
    if (existing) {
      throw new ConflictError(
        'An account with this email address already exists.',
        'EMAIL_ALREADY_EXISTS',
      );
    }

    const passwordHash = await hashPassword(input.password);
    const created = await userRepository.create({
      fullName: input.fullName,
      email: input.email.toLowerCase(),
      passwordHash,
      phone: input.phone ?? null,
      role: input.role,
      isActive: true,
    });

    const token = signAccessToken({
      sub: created.id,
      role: created.role,
      email: created.email,
    });

    return {
      user: toPublicUser(created),
      token,
    };
  },

  /**
   * Authenticates an existing user with email + password and issues a Bearer JWT.
   * @throws {UnauthorizedError} On invalid credentials.
   * @throws {ForbiddenError} When the account has been deactivated by an Admin.
   */
  async login(input: LoginInput): Promise<AuthResponse> {
    const user = await userRepository.findByEmail(input.email);
    if (!user) {
      // Uniform message avoids disclosing whether an email exists in the database.
      throw new UnauthorizedError('Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    const isPasswordValid = await verifyPassword(input.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    if (!user.isActive) {
      throw new ForbiddenError(
        'Your account has been deactivated. Please contact support.',
        'ACCOUNT_INACTIVE',
      );
    }

    const token = signAccessToken({
      sub: user.id,
      role: user.role,
      email: user.email,
    });

    return {
      user: toPublicUser(user),
      token,
    };
  },

  /**
   * Loads the authenticated user's profile along with a doctor profile summary when applicable.
   */
  async getCurrentUser(userId: number) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
    }

    let providerProfileSummary = null;
    if (user.role === 'doctor') {
      const profile = await providerProfileRepository.findByUserId(user.id);
      if (profile) {
        providerProfileSummary = {
          id: profile.id,
          licenseNumber: profile.licenseNumber,
          verificationStatus: profile.verificationStatus,
          clinicName: profile.clinicName,
          city: profile.city,
        };
      }
    }

    return {
      ...toPublicUser(user),
      providerProfile: providerProfileSummary,
    };
  },

  /**
   * Updates the authenticated user's basic account details (`fullName`, `phone`).
   */
  async updateCurrentUser(userId: number, input: UpdateMeInput): Promise<PublicUserDto> {
    const updated = await userRepository.updateById(userId, {
      ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
    });

    if (!updated) {
      throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
    }

    return toPublicUser(updated);
  },
};
