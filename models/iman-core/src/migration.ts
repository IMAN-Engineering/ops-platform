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

import {
  createDefaultSpace,
  tryUpgrade,
  type MigrateOperation,
  type MigrationClient,
  type MigrationUpgradeClient
} from '@hcengineering/model'
import imanCore, { imanCoreId } from '@hcengineering/iman-core'

/**
 * Seeds the default ITOps space. It MUST live in `core.space.Space` (DOMAIN_SPACE),
 * never `core.space.Model` — a Space placed in the model stream is replayed by the
 * browser's `buildModel` before the hierarchy is complete and throws
 * `ancestors not found: iman-core:class:ITOpsSpace`. `createDefaultSpace` also
 * relocates a pre-existing doc found under the wrong class/space into core.space.Space.
 */
async function createDefaults (client: MigrationUpgradeClient): Promise<void> {
  await createDefaultSpace(
    client,
    imanCore.space.ITOps,
    {
      name: 'ITOps',
      description: 'Internal-ops tickets',
      autoJoin: true,
      type: imanCore.spaceType.ITOpsTickets
    },
    imanCore.class.ITOpsSpace
  )
}

export const imanCoreOperation: MigrateOperation = {
  async migrate (client: MigrationClient): Promise<void> {},
  async upgrade (state, client, mode): Promise<void> {
    await tryUpgrade(mode, state, client, imanCoreId, [
      {
        state: 'create-default-itops-space',
        func: createDefaults
      }
    ])
  }
}
