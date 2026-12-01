import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ChatService } from './chat.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AskQuestionDTO } from './dto/ask-question.dto';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private chatService: ChatService) {}

  @Post('/documents/:documentId/answer')
  @HttpCode(200)
  answer(
    @Param('documentId') documentId: string,
    @CurrentUser() user: { id: string },
    @Body() dto: AskQuestionDTO,
  ) {
    return this.chatService.answer(documentId, user.id, dto.question);
  }

  @Get('/documents/:documentId/messages')
  getHistory(
    @Param('documentId') documentId: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.chatService.getHistory(documentId, user.id);
  }
}
