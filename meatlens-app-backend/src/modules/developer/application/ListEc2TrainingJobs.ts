import type { Ec2TrainingJobService } from "../infrastructure/Ec2TrainingJobService";

export class ListEc2TrainingJobs {
  constructor(private readonly service: Pick<Ec2TrainingJobService, "listJobs">) {}
  execute(ownerId: string): ReturnType<Ec2TrainingJobService["listJobs"]> {
    return this.service.listJobs(ownerId);
  }
}
