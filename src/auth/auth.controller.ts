import { Body, Controller, Post, HttpStatus } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) { }

    @Post('register')
    async register(
        @Body('name') name: string,
        @Body('email') email: string,
        @Body('password') password: string
    ) {
        const result = await this.authService.register(name, email, password);
        return {
            statusCode: HttpStatus.CREATED,
            success: true,
            message: result.message,
            data: result.user
        };
    }

    @Post('login')
    async login(
        @Body('email') email: string,
        @Body('password') password: string
    ) {
        const result = await this.authService.login(email, password);
        return {
            statusCode: HttpStatus.OK,
            success: true,
            message: result.message,
            data: {
                access_token: result.access_token,
                user: result.user
            }
        };
    }
}
