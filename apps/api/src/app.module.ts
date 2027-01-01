import { Module } from "@nestjs/common";
import { DatabaseService } from "./database.service";
import { appProviders } from "./http";
import { ApiController } from "./api.controller";

@Module({
  controllers: [ApiController],
  providers: [DatabaseService, ...appProviders],
})
export class AppModule {}
