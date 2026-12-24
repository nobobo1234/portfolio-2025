import { beforeNavigate } from '$app/navigation';
import type { SubmitFunction } from '@sveltejs/kit';

/**
 * Tracks unsaved changes and saving for one admin form. Create it while the component
 * initialises. Saving happens in the background, so a failed save never loses any input.
 */
export class AdminForm {
	dirty = $state(false);
	saving = $state(false);
	saved = $state(false);
	/** Set when the server could not be reached or crashed; validation errors come from the action. */
	failure = $state('');

	constructor() {
		beforeNavigate((navigation) => {
			if (!this.dirty) return;
			// When leaving the site the browser shows its own warning.
			if (navigation.willUnload || !confirm('You have unsaved changes. Leave the page?')) {
				navigation.cancel();
			}
		});
	}

	touch = () => {
		this.dirty = true;
		this.saved = false;
	};

	submit: SubmitFunction = () => {
		this.saving = true;
		this.failure = '';
		// Cleared now, so anything typed while saving counts as a new change.
		this.dirty = false;

		return async ({ result, update }) => {
			this.saving = false;

			if (result.type === 'success' || result.type === 'redirect') {
				this.saved = !this.dirty;
				await update({ reset: false });
				return;
			}

			this.dirty = true;
			if (result.type === 'failure') await update({ reset: false });
			else
				this.failure = 'Could not save. Check your connection and whether you are still logged in.';
		};
	};
}
