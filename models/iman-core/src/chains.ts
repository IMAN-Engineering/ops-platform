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

import { type Ref, type Role } from '@hcengineering/core'
import { type Builder } from '@hcengineering/model'
import core from '@hcengineering/model-core'
import imanCore, { imanCoreId, type ApprovalChain, type ApprovalStep } from '@hcengineering/iman-core'

interface ChainSeed {
  name: string
  ticketType: string
  role: Ref<Role>
}

// Phase 1 placeholders — one single-step ROLE chain per v1 ticket type. Phase 2+
// replaces these with the real per-type chains (multi-step, amount-based, etc.).
const DEFAULT_CHAINS: ChainSeed[] = [
  { name: 'Default Device approval', ticketType: 'DEVICE', role: imanCore.role.HelpDesk },
  { name: 'Default Access approval', ticketType: 'ACCESS', role: imanCore.role.HelpDesk },
  { name: 'Default Purchase approval', ticketType: 'PURCHASE', role: imanCore.role.VPMgmt },
  { name: 'Default RFC approval', ticketType: 'RFC', role: imanCore.role.HelpDesk }
]

/**
 * Seeds one active single-step ApprovalChain per default ticket type. Stable
 * deterministic ids keep the model idempotent across rebuilds.
 */
export function defineDefaultChains (builder: Builder): void {
  for (const seed of DEFAULT_CHAINS) {
    const chainId = `${imanCoreId}:chain:${seed.ticketType}` as Ref<ApprovalChain>
    const stepId = `${imanCoreId}:step:${seed.ticketType}-0` as Ref<ApprovalStep>

    builder.createDoc(
      imanCore.class.ApprovalStep,
      core.space.Model,
      {
        chain: chainId,
        order: 0,
        mode: 'SEQUENTIAL',
        approverType: 'ROLE',
        approverRef: seed.role,
        requiredApprovals: 1
      },
      stepId
    )

    builder.createDoc(
      imanCore.class.ApprovalChain,
      core.space.Model,
      {
        name: seed.name,
        ticketType: seed.ticketType,
        version: 1,
        isActive: true,
        steps: [stepId]
      },
      chainId
    )
  }
}
