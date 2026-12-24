<script lang="ts">
    import { aniFrom } from '$lib/animate'
</script>

<div 
    class="line"
    use:aniFrom={{
        width: 0,
        ease: 'none',
        scrollTrigger: {
            start: 'top bottom',
            end: 'bottom center',
            scrub: true
        }
    }}
></div>

<style lang="scss">
    .line {
        height: 1px;
        width: 100%;
        background-color: black;
    }
</style>
