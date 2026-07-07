import { PipelineOrchestrator } from '../src/pipeline/pipeline.orchestrator';
import { PIPELINE_STAGE_NAMES } from '../src/pipeline/pipeline.types';

describe('PipelineOrchestrator', () => {
  const jobStatusUpdater = {
    updateStage: jest.fn().mockResolvedValue(undefined),
  };

  const tokenResolver = {
    resolveToken: jest.fn().mockResolvedValue('figd_mock_token'),
  };

  const reportPersister = {
    createFromPayload: jest.fn().mockResolvedValue({ id: 'report-1' }),
  };

  const designSnapshotService = {
    persistFromContext: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.FIGMA_CONNECTOR_MOCK = 'true';
    process.env.AI_REVIEW_PROVIDER = 'mock';
  });

  afterEach(() => {
    delete process.env.FIGMA_CONNECTOR_MOCK;
    delete process.env.AI_REVIEW_PROVIDER;
  });

  it('runs stages in order and completes with report id', async () => {
    const orchestrator = new PipelineOrchestrator(
      jobStatusUpdater as never,
      tokenResolver as never,
      reportPersister as never,
      designSnapshotService as never,
    );

    const result = await orchestrator.run({
      id: 'job-1',
      userId: 'user-1',
      figmaFileId: 'abc123',
      figmaNodeId: '10:100',
    });

    expect(result).toEqual({ success: true, reportId: 'report-1' });
    expect(jobStatusUpdater.updateStage.mock.calls.map((call) => call[1])).toEqual(
      PIPELINE_STAGE_NAMES,
    );
    expect(reportPersister.createFromPayload).toHaveBeenCalled();
    const payload = reportPersister.createFromPayload.mock.calls[0][2];
    expect(payload.findings.length).toBeGreaterThan(0);
    expect(payload.scores.overall_ux).toBeLessThanOrEqual(100);
  });

  it('stops pipeline when url validation fails', async () => {
    const orchestrator = new PipelineOrchestrator(
      jobStatusUpdater as never,
      tokenResolver as never,
      reportPersister as never,
      designSnapshotService as never,
    );

    const result = await orchestrator.run({
      id: 'job-2',
      userId: 'user-1',
      figmaFileId: 'abc123',
      figmaNodeId: null,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.failedStage).toBe('url_validation');
      expect(result.errorCode).toBe('INVALID_JOB_TARGET');
    }
    expect(reportPersister.createFromPayload).not.toHaveBeenCalled();
  });
});
