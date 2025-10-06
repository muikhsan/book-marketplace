import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  InternalServerErrorException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { User } from '../schemas/user.schema';
import { RegisterDto, LoginDto } from '../dto/auth.dto';
import { RedisService } from '../redis/redis.service';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private userModel: Model<User>,
    private jwtService: JwtService,
    private redisService: RedisService,
    private configService: ConfigService,
  ) {}

  async register(registerDto: RegisterDto) {
    const existingUser = await this.userModel.findOne({ email: registerDto.email });

    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    const hashedPassword = await bcrypt.hash(registerDto.password, 10);

    const user = new this.userModel({
      email: registerDto.email,
      password: hashedPassword,
      role: registerDto.role,
    });

    await user.save();

    return {
      message: 'User registered successfully',
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
      },
    };
  }

  async login(loginDto: LoginDto) {
    const user = await this.userModel.findOne({ email: loginDto.email });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(loginDto.password, user.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Generate unique token ID for single device session
    const tokenId = uuidv4();

    // Invalidate previous session
    const oldToken = await this.redisService.get(`user:${user._id}:token`);
    if (oldToken) {
      // Previous session will be invalidated automatically when new token is set
      await this.redisService.del(`user:${user._id}:token`);
    }

    const payload = {
      sub: user._id,
      email: user.email,
      role: user.role,
      jti: tokenId, // JWT ID for unique token tracking
    };

    const accessToken = this.jwtService.sign(payload);

    // Store token in Redis with expiration (1 hour)
    const expirationTime = 3600; // 1 hour in seconds
    await this.redisService.set(`user:${user._id}:token`, tokenId, expirationTime);

    // Update last login
    user.lastLoginAt = new Date();
    await user.save();

    return {
      access_token: accessToken,
      expires_in: expirationTime,
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
      },
    };
  }

  async logout(userId: string) {
    // Remove token from Redis
    await this.redisService.del(`user:${userId}:token`);
    
    return {
      message: 'Logged out successfully',
    };
  }
}
