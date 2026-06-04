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
  import { createEventDispatcher } from 'svelte'
  import { Card } from '@hcengineering/presentation'
  import { getEmbeddedLabel } from '@hcengineering/platform'
  import { EditBox } from '@hcengineering/ui'

  const dispatch = createEventDispatcher()
  let comment = ''
  $: canSave = comment.trim().length > 0

  function submit (): void {
    dispatch('close', comment.trim())
  }
</script>

<Card
  label={getEmbeddedLabel('Reject ticket')}
  okAction={submit}
  {canSave}
  okLabel={getEmbeddedLabel('Reject')}
  on:close={() => dispatch('close')}
>
  <div class="reject-form">
    <EditBox bind:value={comment} placeholder={getEmbeddedLabel('Reason for rejection (required)')} autoFocus />
  </div>
</Card>

<style lang="scss">
  .reject-form {
    min-width: 28rem;
    padding: 0.5rem 0;
  }
</style>
