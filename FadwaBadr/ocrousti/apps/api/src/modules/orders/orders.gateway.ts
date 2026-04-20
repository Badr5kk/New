import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: 'orders',
})
export class OrdersGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(OrdersGateway.name);

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join-store')
  handleJoinStore(@ConnectedSocket() client: Socket, @MessageBody() storeId: string) {
    client.join(`store:${storeId}`);
    return { event: 'joined', data: `Joined store ${storeId}` };
  }

  @SubscribeMessage('join-kitchen')
  handleJoinKitchen(@ConnectedSocket() client: Socket, @MessageBody() station: string) {
    client.join(`kitchen:${station}`);
    return { event: 'joined', data: `Joined kitchen ${station}` };
  }

  // ─── Emit helpers (called from services) ─────────────────────────────────

  emitOrderCreated(storeId: string, order: any) {
    this.server.to(`store:${storeId}`).emit('order:created', order);
  }

  emitOrderStatusChanged(storeId: string, order: any) {
    this.server.to(`store:${storeId}`).emit('order:status-changed', order);
  }

  emitKitchenTicket(station: string, ticket: any) {
    this.server.to(`kitchen:${station}`).emit('kitchen:new-ticket', ticket);
  }

  emitPrinterFailed(storeId: string, printJob: any) {
    this.server.to(`store:${storeId}`).emit('printer:failed', printJob);
  }
}
