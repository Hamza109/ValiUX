import { PipelineOrchestrator } from '../src/pipeline/pipeline.orchestrator';

describe('pipeline benchmark', () => {
  const jobStatusUpdater = {
    updateStage: jest.fn().mockResolvedValue(undefined),
  };

  const tokenResolver = {
    resolveToken: jest.fn().mockResolvedValue('figd_mock_token'),
  };

  const reportPersister = {
    createFromPayload: jest.fn().mockResolvedValue({ id: 'report-bench' }),
  };

  const designSnapshotService = {
    persistFromContext: jest.fn().mockResolvedValue(undefined),
  };

  beforeAll(() => {
    process.env.FIGMA_CONNECTOR_MOCK = 'true';
  });

  afterAll(() => {
    delete process.env.FIGMA_CONNECTOR_MOCK;
  });

  it('completes typical frame pipeline under 30 seconds', async () => {
    const orchestrator = new PipelineOrchestrator(
      jobStatusUpdater as never,
      tokenResolver as never,
      reportPersister as never,
      designSnapshotService as never,
    );

    const started = Date.now();
    const result = await orchestrator.run({
      id: 'bench-job',
      userId: 'user-bench',
      figmaFileId: 'abc123',
      figmaNodeId: '10:100',
    });
    const elapsedMs = Date.now() - started;

    expect(result.success).toBe(true);
    expect(elapsedMs).toBeLessThan(30_000);
  }, 35_000);
});
