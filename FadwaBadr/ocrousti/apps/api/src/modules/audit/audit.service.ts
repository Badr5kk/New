import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditAction } from '@prisma/client';

interface AuditParams {
  userId?: string;
  action: AuditAction;
  entityType: string;
  entityId: string;
  oldValue?: any;
  newValue?: any;
  ipAddress?: string;
  terminalId?: string;
  metadata?: any;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(params: AuditParams): Promise<void> {
    try {
      await this.prisma.auditLog.create({ data: params });
    } catch {
      // Audit log failures must never break the main flow
      console.error('[AuditService] Failed to write audit log:', params);
    }
  }

  getLogs(filters: { entityType?: string; entityId?: string; userId?: string; limit?: number }) {
    return this.prisma.auditLog.findMany({
      where: {
        ...(filters.entityType && { entityType: filters.entityType }),
        ...(filters.entityId && { entityId: filters.entityId }),
        ...(filters.userId && { userId: filters.userId }),
      },
      orderBy: { createdAt: 'desc' },
      take: filters.limit ?? 100,
      include: { user: { select: { name: true, email: true } } },
    });
  }
}
