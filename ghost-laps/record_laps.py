"""Record where each RaceMind agent really drives on fixed CarRacing-v3 tracks.

Reads the saved agents only; writes everything next to this script.
Usage: python record_laps.py "<RaceMind folder>" AGENTS SEEDS [MAX_STEPS] [WORKERS]
  e.g. python record_laps.py "../RaceMind AI" 900k 1000-1029 1000 10
"""
import json, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

OUT = Path(__file__).resolve().parent / "raw"
# Named by the training step each file was really saved at (checkpoint_state.json).
AGENTS = {"random": None, "100k": "ppo_100k/best.zip", "400k": "ppo_500k/best.zip",
          "900k": "ppo_1m/best.zip"}  # 900k is the published baseline (598.42)
_models = {}


def run(job):
    root, agent, seed, max_steps = job
    import gymnasium as gym, numpy as np, torch
    from stable_baselines3 import PPO
    torch.set_num_threads(1)
    if AGENTS[agent] and agent not in _models:
        _models[agent] = PPO.load(str(Path(root) / "data/checkpoints" / AGENTS[agent]), device="cpu")
    env = gym.make("CarRacing-v3", continuous=True, max_episode_steps=max_steps)
    obs, _ = env.reset(seed=seed)
    env.action_space.seed(seed)
    u = env.unwrapped
    track = [[round(float(t[2]), 3), round(float(t[3]), 3)] for t in u.track]
    line = np.array(track)
    frames, total, done, info, at_1000 = [], 0.0, False, {}, None
    while not done:
        action = env.action_space.sample() if agent == "random" else _models[agent].predict(obs, deterministic=True)[0]
        obs, reward, terminated, truncated, info = env.step(action)
        total += float(reward)
        h = u.car.hull
        x, y = float(h.position[0]), float(h.position[1])
        off = float(np.hypot(line[:, 0] - x, line[:, 1] - y).min())
        # x, y, heading, speed, distance to centre line, tiles visited, steering
        frames.append([round(v, 3) for v in (x, y, float(h.angle), float(np.hypot(*h.linearVelocity)), off,
                                            u.tile_visited_count, float(action[0]))])
        if len(frames) == 1000:
            at_1000 = round(total, 2)
        done = terminated or truncated
    env.close()
    res = {"agent": agent, "seed": seed, "reward": round(total, 2), "steps": len(frames), "reward_at_1000": at_1000,
           "progress": round(u.tile_visited_count / len(track), 4), "lap_finished": bool(info.get("lap_finished", False)),
           "fps": 50, "half_width": 40 / 6, "track": track, "frames": frames}
    (OUT / f"{agent}_{seed}_{max_steps}.json").write_text(json.dumps(res, separators=(",", ":")))
    on = float(np.mean([f[4] <= 40 / 6 for f in frames]))
    return {**{k: res[k] for k in ("agent", "seed", "reward", "reward_at_1000", "steps", "progress", "lap_finished")}, "on_track": round(on, 3)}


if __name__ == "__main__":
    root, agents, seeds = sys.argv[1:4]
    max_steps = int(sys.argv[4]) if len(sys.argv) > 4 else 1000
    workers = int(sys.argv[5]) if len(sys.argv) > 5 else 6
    if "-" in seeds:
        a, b = map(int, seeds.split("-"))
        seeds = range(a, b + 1)
    else:
        seeds = map(int, seeds.split(","))
    seeds = list(seeds)
    OUT.mkdir(exist_ok=True)
    jobs = [(root, g, s, max_steps) for g in agents.split(",") for s in seeds]
    with ProcessPoolExecutor(workers) as ex:
        for r in ex.map(run, jobs):
            print(json.dumps(r), flush=True)
