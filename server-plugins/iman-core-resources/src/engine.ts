//
// Copyright © 2026 IMAN Engineering.
//
// Licensed under the Eclipse Public License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License. You may
// obtain a copy of the License at https://www.eclipse.org/legal/epl-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
//
// See the License for the specific language governing permissions and
// limitations under the License.
//

import type { AccountUuid, Ref, Timestamp } from '@hcengineering/core'
import type {
  ApprovalChain,
  ApprovalDecision,
  ApprovalStep,
  Ticket,
  TicketStatus
} from '@hcengineering/iman-core'

//
// Pure, dependency-free approval engine. The server triggers gather data via
// TriggerControl and delegate every decision to these functions, which keeps
// the routing logic unit-testable without a transactor. Phase 1.5 (conditions,
// parallel / n-of-m, dynamic approvers) extends these without touching wiring.
//

/**
 * Field changes the engine wants applied to a Ticket.
 * @public
 */
export interface TicketChanges {
  status?: TicketStatus
  chain?: Ref<ApprovalChain>
  currentStep?: Ref<ApprovalStep>
  completedAt?: Timestamp
}

/**
 * Result of routing a ticket on DRAFT → SUBMITTED.
 * @public
 */
export interface SubmitRoutingResult {
  ticket: TicketChanges
  // When set, the engine also wants a system ApprovalAction(REJECTED) with this comment.
  rejectionComment?: string
}

function orderSteps (steps: ApprovalStep[]): ApprovalStep[] {
  return [...steps].sort((a, b) => a.order - b.order)
}

/**
 * Phase 1: pick the single active chain matching the ticket type and point the
 * ticket at its first step. No active chain (or an empty chain) → REJECTED.
 * @public
 */
export function routeOnSubmit (activeChains: ApprovalChain[], steps: ApprovalStep[]): SubmitRoutingResult {
  if (activeChains.length === 0) {
    return { ticket: { status: 'REJECTED' }, rejectionComment: 'no matching chain' }
  }
  const chain = activeChains[0]
  const ordered = orderSteps(steps)
  const first = ordered[0]
  if (first === undefined) {
    return { ticket: { status: 'REJECTED' }, rejectionComment: 'chain has no steps' }
  }
  return { ticket: { status: 'IN_REVIEW', chain: chain._id, currentStep: first._id } }
}

/**
 * Outcome of processing an ApprovalAction against the ticket's current step.
 * @public
 */
export type ActionOutcome =
  | { kind: 'ignored' } // action not against the current step
  | { kind: 'ineligible' } // approver not allowed → reject the action mutation
  | { kind: 'invalid', reason: string } // unsupported step config for Phase 1
  | { kind: 'advance', ticket: TicketChanges } // approved, move to next step
  | { kind: 'approved', ticket: TicketChanges } // approved, chain complete
  | { kind: 'rejected', ticket: TicketChanges } // rejected decision

/**
 * Phase 1 eligibility: ROLE → approver must be a member of the role; USER →
 * approver must equal the step's approverRef.
 * @public
 */
export function isApproverEligible (step: ApprovalStep, approver: AccountUuid, roleMembers: AccountUuid[]): boolean {
  if (step.approverType === 'USER') {
    return (step.approverRef as AccountUuid) === approver
  }
  // ROLE
  return roleMembers.includes(approver)
}

/**
 * Phase 1 step processing. `roleMembers` is the resolved member list of the
 * step's role (empty for USER steps). `now` is injected for testability.
 * @public
 */
export function processAction (
  decision: ApprovalDecision,
  approver: AccountUuid,
  actionStep: Ref<ApprovalStep> | undefined,
  currentStep: ApprovalStep,
  chainSteps: ApprovalStep[],
  roleMembers: AccountUuid[],
  now: Timestamp
): ActionOutcome {
  if (actionStep !== currentStep._id) {
    return { kind: 'ignored' }
  }
  // Phase 1 only supports a single sequential approval per step.
  if (currentStep.mode !== 'SEQUENTIAL') {
    return { kind: 'invalid', reason: `unsupported step mode: ${String(currentStep.mode)}` }
  }
  if (currentStep.requiredApprovals !== 1) {
    return { kind: 'invalid', reason: `requiredApprovals must be 1, got ${currentStep.requiredApprovals}` }
  }
  if (!isApproverEligible(currentStep, approver, roleMembers)) {
    return { kind: 'ineligible' }
  }
  if (decision === 'REJECTED') {
    return { kind: 'rejected', ticket: { status: 'REJECTED', completedAt: now } }
  }
  // APPROVED → advance to the next step, or complete the chain.
  const ordered = orderSteps(chainSteps)
  const next = ordered.find((s) => s.order > currentStep.order)
  if (next !== undefined) {
    return { kind: 'advance', ticket: { currentStep: next._id } }
  }
  return { kind: 'approved', ticket: { status: 'APPROVED', completedAt: now } }
}
