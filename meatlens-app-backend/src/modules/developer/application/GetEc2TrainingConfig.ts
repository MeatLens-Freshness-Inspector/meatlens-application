import type { Ec2TrainingJobService } from "../infrastructure/Ec2TrainingJobService";

export class GetEc2TrainingConfig {
  constructor(private readonly service: Pick<Ec2TrainingJobService, "getConfig">) {}
  execute(): ReturnType<Ec2TrainingJobService["getConfig"]> {
    return this.service.getConfig();
  }
}
