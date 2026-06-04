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

import { type Builder, Mixin } from '@hcengineering/model'
import core from '@hcengineering/model-core'
import view from '@hcengineering/model-view'
import workbench from '@hcengineering/model-workbench'
import { getEmbeddedLabel } from '@hcengineering/platform'
import imanCore, { TTicket } from '@hcengineering/model-iman-core'
import { type DeviceTicket, itopsId } from '@hcengineering/itops'

import itops from '@hcengineering/itops-resources/src/plugin'

export { itopsId } from '@hcengineering/itops'
export { default } from '@hcengineering/itops'

/**
 * Phase 0 DeviceTicket Mixin — zero own fields. Proves a domain plugin can
 * mix onto the shared iman-core.class.Ticket Class across package boundaries.
 * @public
 */
@Mixin(itops.mixin.DeviceTicket, imanCore.class.Ticket)
export class TDeviceTicket extends TTicket implements DeviceTicket {}

export function createModel (builder: Builder): void {
  builder.createModel(TDeviceTicket)

  builder.createDoc(
    workbench.class.Application,
    core.space.Model,
    {
      label: getEmbeddedLabel('ITOps'),
      icon: view.icon.Views,
      alias: itopsId,
      hidden: false,
      position: 'top',
      component: itops.component.Tickets
    },
    itops.app.ITOps
  )
}
