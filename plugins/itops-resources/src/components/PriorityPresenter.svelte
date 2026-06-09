<!--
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
-->
<script lang="ts">
  import { type Asset, getEmbeddedLabel } from '@hcengineering/platform'
  import { Icon, Label } from '@hcengineering/ui'
  import tracker from '@hcengineering/tracker'
  import { type Ticket, type TicketPriority } from '@hcengineering/iman-core'

  export let value: Ticket
  export let kind: 'list' | undefined = undefined

  const icons: Record<TicketPriority, Asset> = {
    URGENT: tracker.icon.PriorityUrgent,
    HIGH: tracker.icon.PriorityHigh,
    MEDIUM: tracker.icon.PriorityMedium,
    LOW: tracker.icon.PriorityLow
  }
  const labels: Record<TicketPriority, string> = {
    URGENT: 'Urgent',
    HIGH: 'High',
    MEDIUM: 'Medium',
    LOW: 'Low'
  }
</script>

<div class="flex-row-center flex-no-shrink" class:gap-2={kind !== 'list'} class:gap-1-5={kind === 'list'}>
  <Icon icon={icons[value.priority]} size={'small'} />
  {#if kind !== 'list'}
    <span class="overflow-label"><Label label={getEmbeddedLabel(labels[value.priority])} /></span>
  {/if}
</div>
