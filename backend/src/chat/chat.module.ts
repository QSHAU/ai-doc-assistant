import { Module } from '@nestjs/common';
import { DocumentsModule } from '../documents/documents.module';
import { AiModule } from '../ai/ai.module';
import { ChatService } from './chat.service';
import { ChatController } from './chat.controller';

@Module({
  imports: [DocumentsModule, AiModule],
  exports: [ChatService],
  providers: [ChatService],
  controllers: [ChatController],
})
export class ChatModule {}
