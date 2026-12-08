import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { WorkspaceWriteGuard } from '../auth/workspace-write.guard';
import { CurrentWorkspace } from '../auth/current-user.decorator';
import {
  CreateExpenseDto,
  CreateIncomeDto,
  CreateSubscriptionDto,
  UpdateSubscriptionDto,
} from './finance.dto';
import { FinanceService } from './finance.service';

@ApiTags('Finance')
@Controller('finance')
@UseGuards(WorkspaceWriteGuard)
export class FinanceController {
  constructor(private readonly finance: FinanceService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Resumo financeiro, categorias, assinaturas e recomendações' })
  summary(@CurrentWorkspace() workspaceId: string) {
    return this.finance.summary(workspaceId);
  }

  @Get('expenses')
  @ApiOperation({ summary: 'Lista gastos' })
  expenses(@CurrentWorkspace() workspaceId: string) {
    return this.finance.listExpenses(workspaceId);
  }

  @Post('expenses')
  @ApiOperation({ summary: 'Registra um gasto' })
  createExpense(@CurrentWorkspace() workspaceId: string, @Body() dto: CreateExpenseDto) {
    return this.finance.createExpense(workspaceId, dto);
  }

  @Delete('expenses/:id')
  @ApiOperation({ summary: 'Remove um gasto' })
  removeExpense(@CurrentWorkspace() workspaceId: string, @Param('id') id: string) {
    return this.finance.removeExpense(workspaceId, id);
  }

  @Post('incomes')
  @ApiOperation({ summary: 'Registra uma receita' })
  createIncome(@CurrentWorkspace() workspaceId: string, @Body() dto: CreateIncomeDto) {
    return this.finance.createIncome(workspaceId, dto);
  }

  @Delete('incomes/:id')
  @ApiOperation({ summary: 'Remove uma receita' })
  removeIncome(@CurrentWorkspace() workspaceId: string, @Param('id') id: string) {
    return this.finance.removeIncome(workspaceId, id);
  }

  @Post('subscriptions')
  @ApiOperation({ summary: 'Cadastra uma assinatura' })
  createSubscription(
    @CurrentWorkspace() workspaceId: string,
    @Body() dto: CreateSubscriptionDto,
  ) {
    return this.finance.createSubscription(workspaceId, dto);
  }

  @Patch('subscriptions/:id')
  @ApiOperation({ summary: 'Atualiza uma assinatura' })
  updateSubscription(
    @CurrentWorkspace() workspaceId: string,
    @Param('id') id: string,
    @Body() dto: UpdateSubscriptionDto,
  ) {
    return this.finance.updateSubscription(workspaceId, id, dto);
  }

  @Post('subscriptions/:id/used')
  @ApiOperation({ summary: 'Marca a assinatura como usada hoje' })
  markUsed(@CurrentWorkspace() workspaceId: string, @Param('id') id: string) {
    return this.finance.markUsed(workspaceId, id);
  }

  @Delete('subscriptions/:id')
  @ApiOperation({ summary: 'Cancela uma assinatura' })
  cancelSubscription(@CurrentWorkspace() workspaceId: string, @Param('id') id: string) {
    return this.finance.cancelSubscription(workspaceId, id);
  }
}
