# syntax=docker/dockerfile:1

FROM rust:1.94-slim-bookworm AS builder
WORKDIR /app

# Build dependencies against a stub first so they stay cached across source edits.
COPY Cargo.toml Cargo.lock ./
RUN mkdir src && echo 'fn main() {}' > src/main.rs && touch src/lib.rs \
    && cargo build --release --locked \
    && rm -rf src

COPY src ./src
RUN touch src/main.rs src/lib.rs && cargo build --release --locked

FROM debian:bookworm-slim
RUN useradd --system --no-create-home emojirama
COPY --from=builder /app/target/release/emojirama-server /usr/local/bin/emojirama-server
USER emojirama
ENV PORT=8787
EXPOSE 8787
CMD ["emojirama-server"]
