import type { CreateEc2TrainingJobInput } from "../../../types/developerDashboard";
import type { Ec2TrainingJobService } from "../infrastructure/Ec2TrainingJobService";

export class CreateEc2TrainingJob {
  constructor(private readonly service: Pick<Ec2TrainingJobService, "createAndStartJob">) {}
  execute(
    ownerId: string,
    input: CreateEc2TrainingJobInput,
    requestBaseUrl: string,
  ): ReturnType<Ec2TrainingJobService["createAndStartJob"]> {
    return this.service.createAndStartJob(ownerId, input, requestBaseUrl);
  }
}
