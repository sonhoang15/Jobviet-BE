import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class AuthMiddleware implements NestMiddleware {
    constructor(private jwtService: JwtService) { }

    use(req: Request, res: Response, next: NextFunction) {
        const authHeader = req.headers['authorization'];
        if (!authHeader) throw new UnauthorizedException('Thiếu token');

        const token = authHeader.split(' ')[1];
        if (!token) throw new UnauthorizedException('Token không hợp lệ');

        try {
            const payload = this.jwtService.verify(token, {
                secret: process.env.JWT_SECRET,
            });
            req['user'] = payload;
        } catch (err) {
            throw new UnauthorizedException('Token hết hạn hoặc không hợp lệ');
        }

        next();
    }
}
