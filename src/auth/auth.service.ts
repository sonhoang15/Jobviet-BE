import { Injectable, UnauthorizedException, ConflictException } from "@nestjs/common";
import { PrismaService } from "src/common/prisma.service";
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
    constructor(
        private prismaService: PrismaService,
        private jwtService: JwtService
    ) { }

    private generateToken(id: string, email: string) {
        const payload = { id, email };
        return this.jwtService.sign(payload);
    }

    async register(name: string, email: string, password: string) {
        const existingUser = await this.prismaService.user.findUnique({
            where: { email }
        })
        if (existingUser) {
            throw new ConflictException('Email đã tồn tại');
        }
        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await this.prismaService.user.create({
            data: {
                email,
                password: hashedPassword,
                name
            }
        });

        return {
            message: 'Đăng ký thành công',
            user: {
                id: user.id,
                email: user.email,
                name: user.name
            }
        };
    }

    async login(email: string, password: string) {
        const user = await this.prismaService.user.findUnique({ where: { email } });
        if (!user) {
            throw new UnauthorizedException('Email hoặc mật khẩu không đúng');
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            throw new UnauthorizedException('Email hoặc mật khẩu không đúng');
        }

        const token = this.generateToken(user.id, user.email);

        return {
            message: 'Đăng nhập thành công',
            access_token: token,
            user: {
                id: user.id,
                email: user.email
            }
        };
    }
}