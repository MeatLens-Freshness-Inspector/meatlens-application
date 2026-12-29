import type { CreateColabTrainingJobInput } from "../../../types/developerDashboard";
import type { Ec2TrainingJobService } from "../infrastructure/Ec2TrainingJobService";

export class CreateColabTrainingJob {
  constructor(private readonly service: Pick<Ec2TrainingJobService, "createColabSession">) {}
  execute(
    ownerId: string,
    input: CreateColabTrainingJobInput,
    requestBaseUrl: string,
  ): ReturnType<Ec2TrainingJobService["createColabSession"]> {
    return this.service.createColabSession(ownerId, input, requestBaseUrl);
  }
}
