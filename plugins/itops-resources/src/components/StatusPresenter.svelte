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
  import { getEmbeddedLabel } from '@hcengineering/platform'
  import { getPlatformColorDef, Label, themeStore } from '@hcengineering/ui'
  import { type Ticket, type TicketStatus } from '@hcengineering/iman-core'

  export let value: Ticket

  // Map each status onto a Huly palette index so the dot reads as a native state.
  const meta: Record<TicketStatus, { label: string, color: number }> = {
    DRAFT: { label: 'Draft', color: 9 },
    SUBMITTED: { label: 'Submitted', color: 1 },
    IN_REVIEW: { label: 'In review', color: 0 },
    APPROVED: { label: 'Approved', color: 5 },
    REJECTED: { label: 'Rejected', color: 11 },
    IN_FULFILLMENT: { label: 'In fulfillment', color: 2 },
    ON_HOLD: { label: 'On hold', color: 7 },
    COMPLETED: { label: 'Completed', color: 5 },
    CANCELLED: { label: 'Cancelled', color: 9 }
  }
  $: info = meta[value.status] ?? { label: value.status, color: 9 }
  $: color = getPlatformColorDef(info.color, $themeStore.dark).icon
</script>

<div class="flex-row-center flex-gap-2 flex-no-shrink">
  <div class="dot" style:background-color={color} />
  <span class="overflow-label"><Label label={getEmbeddedLabel(info.label)} /></span>
</div>

<style lang="scss">
  .dot {
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    flex-shrink: 0;
  }
</style>
