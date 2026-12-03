import React from "react";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableRow,
  PageHeader,
} from "../../components";
import { formatSignalValue } from "../../lib/formatters";
import { useMockData } from "../../test/mockStore";

export const ModelsPage: React.FC = () => {
  const { models } = useMockData();
  const activeModel = models.find((m) => m.deployment_status === "active") ?? models[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title="ML Model Registry & Evaluation"
        subtitle="Stage 2a LightGBM public-signal model versions and temporal baseline comparisons (Demo Fixtures)"
      />

      <div className="grid gap-4 md:grid-cols-2">
        {models.map((m) => (
          <Card key={m.model_version_id}>
            <CardHeader
              title={`${m.model_name} (${m.version})`}
              subtitle={m.algorithm}
              action={
                <Badge tone={m.deployment_status === "active" ? "low" : "neutral"}>
                  {m.deployment_status}
                </Badge>
              }
            />
            <CardContent className="space-y-2 text-xs">
              <p>
                <span className="text-muted">Calibration:</span> {m.calibration_status} ·{" "}
                <span className="text-muted">Schema:</span> {m.feature_schema_version}
              </p>
              <p>
                <span className="text-muted">Training Window:</span> {m.training_window}
              </p>
              <p>
                <span className="text-muted">Eval Window:</span> {m.eval_window}
              </p>
              <p className="text-muted">{m.notes}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {activeModel && activeModel.comparisons.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-ink">
            Baseline Comparison ({activeModel.eval_window})
          </h2>
          <DataTable caption="Stage 2a temporal baseline comparisons">
            <DataTableHead>
              <DataTableRow>
                <DataTableCell asHeader>Signal / Model</DataTableCell>
                <DataTableCell asHeader>Avg Precision</DataTableCell>
                <DataTableCell asHeader>NDCG@10</DataTableCell>
                <DataTableCell asHeader>NDCG@20</DataTableCell>
                <DataTableCell asHeader>Brier Score</DataTableCell>
                <DataTableCell asHeader>ECE</DataTableCell>
              </DataTableRow>
            </DataTableHead>
            <DataTableBody>
              {activeModel.comparisons.map((row) => (
                <DataTableRow key={row.target}>
                  <DataTableCell className="font-medium">{row.target}</DataTableCell>
                  <DataTableCell className="font-mono text-xs">{row.average_precision.toFixed(2)}</DataTableCell>
                  <DataTableCell className="font-mono text-xs">{row.ndcg_at_10.toFixed(2)}</DataTableCell>
                  <DataTableCell className="font-mono text-xs">{row.ndcg_at_20.toFixed(2)}</DataTableCell>
                  <DataTableCell className="font-mono text-xs">
                    {formatSignalValue(row.brier_score, { decimals: 3 })}
                  </DataTableCell>
                  <DataTableCell className="font-mono text-xs">
                    {formatSignalValue(row.ece, { decimals: 3 })}
                  </DataTableCell>
                </DataTableRow>
              ))}
            </DataTableBody>
          </DataTable>
        </div>
      )}
    </div>
  );
};
