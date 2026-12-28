<div class="container">
	<div class="color-picker">
		<span>Select LEDs color:</span>
		{#each colors as color}
			<button
				type="button"
				class="swatch"
				class:selected={ledColor === color.value}
				style="background-color: {color.value}"
				title={color.name}
				aria-label={color.name}
				on:click={() => selectColor(color.value)}
			></button>
		{/each}
	</div>

	<div class="display" style="--led-color: {ledColor}">
		{#each matrix as r, i}
		<div>
			{#each r as c, i2}
				<div class="led" class:lit={matrix[i][i2] === 1} on:click={() => toggle(i, i2)}></div>
			{/each}
		</div>
		{/each}
	</div>

	<textarea bind:this={json}>
	{JSON.stringify(
		rotateOutputCW
			? matrix.map((_, row) => matrix[0].map((__, col) => matrix[row][7 - col]))
			: matrix.map((_, row) => matrix[0].map((__, col) => matrix[7 - col][7 - row]))
	)}
	</textarea>

	<div class="controls">
		<button type="button" on:click={rotateCounterClockwise}>
			Rotate 90° CCW
		</button>
		<button type="button" on:click={rotateClockwise}>
			Rotate 90° CW
		</button>
		<button type="button" on:click={invert}>
			Invert
		</button>
		<button type="button" on:click={clear}>
			Clear
		</button>
		<button type="button" on:click={copy}>
			{buttonText}
		</button>
	</div>

	<label class="output-option">
		<input type="checkbox" bind:checked={rotateOutputCW} />
		Rotate exported matrix 90° CCW (for CW wired displays)
	</label>
</div>

<script>
	const colors = [
		{ name: 'Green', value: 'lime' },
		{ name: 'Red', value: '#ff2a2a' },
		{ name: 'Yellow', value: '#ffd000' },
		{ name: 'Blue', value: '#2997ff' },
		{ name: 'White', value: '#ffffff' }
	]

	let json
	let buttonText = 'Copy Matrix to Clipboard'
	let rotateOutputCW = false
	let ledColor = 'lime'
	let matrix = new Array(8).fill(0).map(r => new Array(8).fill(0))

	function selectColor (color) {
		ledColor = color
	}
	
	function toggle (r, c) {
		matrix[r][c] = matrix[r][c] ? 0 : 1
	}

	function rotateClockwise () {
		matrix = matrix.map((_, x) => matrix[0].map((__, y) => matrix[y][7 - x]))
	}

	function rotateCounterClockwise () {
		matrix = matrix.map((_, x) => matrix[0].map((__, y) => matrix[7 - y][x]))
	}

	function invert () {
		matrix = matrix.map(row => row.map(cell => cell ? 0 : 1))
	}

	function clear () {
		matrix = new Array(8).fill(0).map(() => new Array(8).fill(0))
	}
	
	function copy () {
		json.select()
		document.execCommand('copy')
		buttonText = 'Copied!'
		setTimeout(() => {
			buttonText = 'Copy Matrix to Clipboard'
		}, 2000)
	}	
</script>

<style>
	.container {
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		height: 100vh;
		width: 100vh;
	}

	.color-picker {
		display: flex;
		align-items: center;
		gap: 10px;
		margin-bottom: 12px;
		font-family: Arial, sans-serif;
		font-size: 18px;
	}

	.swatch {
		width: 24px;
		height: 24px;
		padding: 0;
		margin: 0;
		border-radius: 50%;
		border: 2px solid #555;
		cursor: pointer;
	}

	.swatch:hover {
		background: initial;
	}

	.swatch.selected {
		border: 3px solid black;
		transform: scale(1.15);
	}

	.display {
		display: flex;
	}

	.controls {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 8px;
	}

	.output-option {
		margin-top: 12px;
		font: 400 18px Arial, sans-serif;
		color: Buttontext;
		display: flex;
		align-items: center;
		gap: 8px;
		cursor: pointer;
	}

	.output-option input {
		width: 16px;
		height: 16px;
		cursor: pointer;
	}
	
	textarea {
		position: absolute;
		left: -400px;
	}
	
	.display > div {
		background-color: black;
	}
	
	.led {
		height: 32px;
		width: 32px;
		margin: 2px;
		border-radius: 16px;
		background-color: grey;
	}
	
	.lit {
		background-color: var(--led-color, lime);
	}

	button {
		margin-top: 12px;
		font-family: Arial, sans-serif;
		font-size: 18px;
		padding: 12px 24px;
		border: 2px solid darkslategrey;
		background: none;
		box-shadow: none;
		border-radius: 0px;
	}

	button:hover {
		background: darkslategrey;
		color: white;
	}
</style>
