import {getProofClassificationLabel} from "@/lib/proofClassification";

export {proofClassifications as classificationLabels} from "@/lib/proofClassification";

export {getProofClassificationLabel as getClassificationLabel};

export function getProjectLabel(value?: string | null) {
  return value === "real-public-client" ? "Client project" : getProofClassificationLabel(value);
}
export type {ProofClassification as CaseStudyClassification} from "@/lib/proofClassification";
