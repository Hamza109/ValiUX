import {
  getStageLabel,
  PIPELINE_STAGE_NAMES,
  type PipelineStageName,
} from '@/lib/validation-stage-labels';

interface ValidationStageStepperProps {
  currentStage?: string;
}

export function ValidationStageStepper({ currentStage }: ValidationStageStepperProps) {
  const activeIndex = currentStage
    ? PIPELINE_STAGE_NAMES.indexOf(currentStage as PipelineStageName)
    : -1;

  return (
    <div className="relative mt-8">
      {/* Vertical line */}
      <div className="absolute bottom-6 left-[15px] top-4 w-px bg-ink-200" aria-hidden />
      
      <ul className="relative space-y-6" aria-label="Validation pipeline stages">
        {PIPELINE_STAGE_NAMES.map((stage, index) => {
          const isComplete = activeIndex >= 0 && index < activeIndex;
          const isActive = stage === currentStage;
          const state = isActive ? 'active' : isComplete ? 'complete' : 'pending';

          return (
            <li key={stage} className="relative flex gap-4">
              <div
                className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 bg-surface transition-colors duration-300 ${
                  state === 'active'
                    ? 'border-brand-500 text-brand-600'
                    : state === 'complete'
                      ? 'border-emerald-500 bg-emerald-500 text-white'
                      : 'border-ink-200 text-ink-300'
                }`}
              >
                {state === 'complete' ? (
                  <svg viewBox="0 0 14 14" fill="none" className="h-3.5 w-3.5" aria-hidden>
                    <path d="M11.6666 3.5L5.24992 9.91667L2.33325 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : state === 'active' ? (
                  <span className="h-2.5 w-2.5 rounded-full bg-brand-500 animate-pulse" aria-hidden />
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-ink-300" aria-hidden />
                )}
              </div>
              <div className="flex flex-col pt-1.5">
                <span
                  className={`text-sm font-medium ${
                    state === 'active'
                      ? 'text-brand-900'
                      : state === 'complete'
                        ? 'text-ink-900'
                        : 'text-ink-400'
                  }`}
                >
                  {getStageLabel(stage)}
                </span>
                {state === 'active' && (
                  <span className="mt-1 text-xs text-ink-500">Processing this stage...</span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
