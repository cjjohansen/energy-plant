// Created by kairos-factory from strandvig.kairos.yml. This file is yours: the factory creates it once and never
// overwrites it. Register real adapters for the ports here; a port with no adapter is answered by its
// stub adapter (StubAdapters.cs), which returns the model's example values or, for a port a processor calls, keeps the call.
// Outside Development the host refuses to start while a port has no adapter, unless Kairos:AllowStubAdapters=true.
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace StrandvigIntegration;

public static class Adapters
{
    public static void Register(IServiceCollection services, IConfiguration configuration)
    {
    }
}
