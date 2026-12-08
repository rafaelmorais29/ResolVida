import { Body, Controller, Get, Header, HttpCode, Patch, Post, Res, UseGuards } from '@nestjs/common';
import { WorkspaceWriteGuard } from '../auth/workspace-write.guard';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { AuthService } from '../auth/auth.service';
import { CurrentUser, type SessionUser } from '../auth/current-user.decorator';
import { DeleteAccountDto, UpdateProfileDto } from './users.dto';
import { UsersService } from './users.service';

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(
    private readonly users: UsersService,
    private readonly auth: AuthService,
  ) {}

  @Get('me')
  @ApiOperation({ summary: 'Usuário, workspace, Life Profile e Life Score' })
  me(@CurrentUser() user: SessionUser) {
    return this.users.me(user.workspaceId, user.userId);
  }

  @Patch('me')
  @UseGuards(WorkspaceWriteGuard)
  @ApiOperation({ summary: 'Atualiza Life Profile e preferências' })
  update(@CurrentUser() user: SessionUser, @Body() dto: UpdateProfileDto) {
    return this.users.update(user.workspaceId, user.userId, dto);
  }

  @Get('me/export')
  @Header('Content-Disposition', 'attachment; filename="resolvida-dados.json"')
  @ApiOperation({ summary: 'Exporta todos os dados pessoais em JSON (LGPD)' })
  exportData(@CurrentUser() user: SessionUser) {
    return this.users.exportData(user.workspaceId, user.userId);
  }

  @Post('me/delete')
  @HttpCode(200)
  @ApiOperation({ summary: 'Exclui definitivamente a conta e os dados associados' })
  async deleteAccount(
    @CurrentUser() user: SessionUser,
    @Body() dto: DeleteAccountDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.users.deleteAccount(user.userId, dto);
    this.auth.clearSessionCookie(res);
    return result;
  }
}
