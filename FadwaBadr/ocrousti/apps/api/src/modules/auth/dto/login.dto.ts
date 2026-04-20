import { IsEmail, IsString, MinLength, IsOptional } from 'class-validator';

export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;
}

export class RefreshTokenDto {
  @IsString()
  refreshToken: string;
}

export class KioskLoginDto {
  @IsString()
  apiKey: string;

  @IsString()
  deviceId: string;
}

export class PinLoginDto {
  @IsString()
  @MinLength(4)
  pin: string;

  @IsOptional()
  @IsString()
  terminalId?: string;
}
