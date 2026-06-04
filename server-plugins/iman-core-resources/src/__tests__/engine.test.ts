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

import { type AccountUuid, type PersonId, type Ref, type Role } from '@hcengineering/core'
import imanCore, { type ApprovalChain, type ApprovalStep } from '@hcengineering/iman-core'
import core from '@hcengineering/core'

import { isApproverEligible, processAction, routeOnSubmit } from '../engine'

// Mirrors the seeded "Default Device approval" chain: single ROLE → HELPDESK step.
const HELPDESK = imanCore.role.HelpDesk
const CHAIN = 'iman-core:chain:DEVICE' as Ref<ApprovalChain>
const alice = 'acc-alice' as AccountUuid // a HELPDESK member
const bob = 'acc-bob' as AccountUuid // NOT a HELPDESK member
const SYSTEM = '' as PersonId
const NOW = 1000 as unknown as number

function makeChain (over: Partial<ApprovalChain> = {}): ApprovalChain {
  return {
    _id: CHAIN,
    _class: imanCore.class.ApprovalChain,
    space: core.space.Model,
    modifiedOn: 0,
    modifiedBy: SYSTEM,
    name: 'Default Device approval',
    ticketType: 'DEVICE',
    version: 1,
    isActive: true,
    steps: ['s0' as Ref<ApprovalStep>],
    ...over
  }
}

function makeStep (id: string, over: Partial<ApprovalStep> = {}): ApprovalStep {
  return {
    _id: id as Ref<ApprovalStep>,
    _class: imanCore.class.ApprovalStep,
    space: core.space.Model,
    modifiedOn: 0,
    modifiedBy: SYSTEM,
    chain: CHAIN,
    order: 0,
    mode: 'SEQUENTIAL',
    approverType: 'ROLE',
    approverRef: HELPDESK,
    requiredApprovals: 1,
    ...over
  }
}

describe('iman-core approval engine', () => {
  // (1) submit → chain attaches, currentStep is the HELPDESK step, IN_REVIEW
  it('routes a DEVICE ticket to the first step on submit', () => {
    const chain = makeChain()
    const step0 = makeStep('s0')
    const r = routeOnSubmit([chain], [step0])
    expect(r.ticket.status).toBe('IN_REVIEW')
    expect(r.ticket.chain).toBe(CHAIN)
    expect(r.ticket.currentStep).toBe(step0._id)
    expect(r.rejectionComment).toBeUndefined()
  })

  it('rejects on submit when no chain matches', () => {
    const r = routeOnSubmit([], [])
    expect(r.ticket.status).toBe('REJECTED')
    expect(r.rejectionComment).toBe('no matching chain')
  })

  // (3) approve as a HELPDESK member → single-step chain completes → APPROVED
  it('completes the chain when the only step is approved by an eligible member', () => {
    const step0 = makeStep('s0')
    const out = processAction('APPROVED', alice, step0._id, step0, [step0], [alice], NOW)
    expect(out.kind).toBe('approved')
    if (out.kind === 'approved') {
      expect(out.ticket.status).toBe('APPROVED')
      expect(out.ticket.completedAt).toBe(NOW)
    }
  })

  // (4) reject path
  it('rejects the ticket on a REJECTED decision', () => {
    const step0 = makeStep('s0')
    const out = processAction('REJECTED', alice, step0._id, step0, [step0], [alice], NOW)
    expect(out.kind).toBe('rejected')
    if (out.kind === 'rejected') {
      expect(out.ticket.status).toBe('REJECTED')
      expect(out.ticket.completedAt).toBe(NOW)
    }
  })

  // (5) eligibility — approving as a non-HELPDESK account is rejected
  it('marks the action ineligible when approver is not a role member', () => {
    const step0 = makeStep('s0')
    const out = processAction('APPROVED', bob, step0._id, step0, [step0], [alice], NOW)
    expect(out.kind).toBe('ineligible')
  })

  // (2) multi-step advance — approving step 0 moves to step 1, stays IN_REVIEW
  it('advances to the next step when more steps remain', () => {
    const step0 = makeStep('s0', { order: 0 })
    const step1 = makeStep('s1', { order: 1 })
    const out = processAction('APPROVED', alice, step0._id, step0, [step0, step1], [alice], NOW)
    expect(out.kind).toBe('advance')
    if (out.kind === 'advance') {
      expect(out.ticket.currentStep).toBe(step1._id)
      expect(out.ticket.status).toBeUndefined() // stays IN_REVIEW
    }
  })

  it('ignores an action targeting a step other than the current one', () => {
    const step0 = makeStep('s0')
    const out = processAction('APPROVED', alice, 'some-other-step' as Ref<ApprovalStep>, step0, [step0], [alice], NOW)
    expect(out.kind).toBe('ignored')
  })

  it('rejects Phase-1-unsupported step configs', () => {
    const parallel = makeStep('s0', { mode: 'PARALLEL' as ApprovalStep['mode'] })
    expect(processAction('APPROVED', alice, parallel._id, parallel, [parallel], [alice], NOW).kind).toBe('invalid')

    const nOfM = makeStep('s0', { requiredApprovals: 2 })
    expect(processAction('APPROVED', alice, nOfM._id, nOfM, [nOfM], [alice], NOW).kind).toBe('invalid')
  })

  it('checks USER-step eligibility by direct account match', () => {
    const userStep = makeStep('s0', { approverType: 'USER', approverRef: alice })
    expect(isApproverEligible(userStep, alice, [])).toBe(true)
    expect(isApproverEligible(userStep, bob, [])).toBe(false)
  })

  it('checks ROLE-step eligibility by membership', () => {
    const roleStep = makeStep('s0', { approverType: 'ROLE', approverRef: HELPDESK as Ref<Role> })
    expect(isApproverEligible(roleStep, alice, [alice])).toBe(true)
    expect(isApproverEligible(roleStep, bob, [alice])).toBe(false)
  })
})
